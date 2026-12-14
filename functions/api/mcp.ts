interface Env {
  ASSETS: {
    fetch(input: Request | string): Promise<Response>;
  };
}

interface JsonRpcRequest {
  jsonrpc: "2.0";
  id?: string | number | null;
  method: string;
  params?: Record<string, unknown>;
}

function rpcOk(id: string | number | null | undefined, result: unknown): Response {
  return new Response(JSON.stringify({ jsonrpc: "2.0", id: id ?? null, result }), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Access-Control-Allow-Origin": "*"
    }
  });
}

function rpcErr(id: string | number | null | undefined, code: number, message: string): Response {
  return new Response(
    JSON.stringify({ jsonrpc: "2.0", id: id ?? null, error: { code, message } }),
    {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Access-Control-Allow-Origin": "*"
      }
    }
  );
}

export async function onRequest(context: { request: Request; env: Env }): Promise<Response> {
  const { request, env } = context;

  if (request.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type"
      }
    });
  }

  if (request.method === "GET") {
    return new Response(
      JSON.stringify({
        name: "kshetraka-atlas-mcp",
        version: "1.0.0",
        protocol: "2024-11-05",
        tools: ["list_layers", "search_india_atlas", "get_region_record"]
      }),
      { headers: { "Content-Type": "application/json; charset=utf-8" } }
    );
  }

  if (request.method !== "POST") {
    return new Response("Method Not Allowed", { status: 405 });
  }

  let body: JsonRpcRequest;
  try {
    body = (await request.json()) as JsonRpcRequest;
  } catch {
    return rpcErr(null, -32700, "Parse error");
  }

  const origin = new URL(request.url).origin;

  if (body.method === "initialize") {
    return rpcOk(body.id, {
      protocolVersion: "2024-11-05",
      serverInfo: { name: "kshetraka-atlas-mcp", version: "1.0.0" },
      capabilities: { tools: {} }
    });
  }

  if (body.method === "tools/list") {
    return rpcOk(body.id, {
      tools: [
        {
          name: "list_layers",
          description: "List all active Kshetraka Atlas dataset plugins (culture, polities, rivers, earth sciences).",
          inputSchema: { type: "object", properties: {} }
        },
        {
          name: "search_india_atlas",
          description: "Search districts, states, layers, and cultural/earth-science topics across India.",
          inputSchema: {
            type: "object",
            properties: { query: { type: "string" }, limit: { type: "number" } },
            required: ["query"]
          }
        },
        {
          name: "get_region_record",
          description: "Retrieve a dataset summary and district/state record for a specific plugin and regionId.",
          inputSchema: {
            type: "object",
            properties: { pluginId: { type: "string" }, regionId: { type: "string" } },
            required: ["pluginId", "regionId"]
          }
        }
      ]
    });
  }

  if (body.method === "tools/call") {
    const name = String(body.params?.name ?? "");
    const args = (body.params?.arguments ?? {}) as Record<string, unknown>;

    if (name === "list_layers") {
      const res = await env.ASSETS.fetch(new Request(`${origin}/data/plugins-catalog.json`));
      const data = await res.json();
      return rpcOk(body.id, { content: [{ type: "text", text: JSON.stringify(data) }] });
    }

    if (name === "search_india_atlas") {
      const q = String(args.query ?? "").toLowerCase().trim();
      const limit = Math.min(Number(args.limit ?? 10), 25);
      const res = await env.ASSETS.fetch(new Request(`${origin}/data/search/atlas-index.json`));
      const entries = (await res.json()) as Array<{ title: string; subtitle?: string; keywords?: string[] }>;
      const hits = entries
        .filter((e) => {
          const hay = `${e.title} ${e.subtitle ?? ""} ${(e.keywords ?? []).join(" ")}`.toLowerCase();
          return q.split(/\s+/).every((tok) => hay.includes(tok));
        })
        .slice(0, limit);
      return rpcOk(body.id, { content: [{ type: "text", text: JSON.stringify(hits) }] });
    }

    if (name === "get_region_record") {
      const pluginId = String(args.pluginId ?? "").replace(/[^a-z0-9-]/g, "");
      const regionId = String(args.regionId ?? "");
      const res = await env.ASSETS.fetch(new Request(`${origin}/data/plugins/${pluginId}.json`));
      if (!res.ok) return rpcErr(body.id, -32602, `Unknown pluginId: ${pluginId}`);
      const dataset = (await res.json()) as {
        records?: Record<string, unknown>;
        stateDefaults?: Record<string, unknown>;
      };
      const stateCode = regionId.split("-").slice(0, 2).join("-");
      const record = dataset.records?.[regionId] ?? dataset.stateDefaults?.[stateCode] ?? null;
      return rpcOk(body.id, { content: [{ type: "text", text: JSON.stringify({ pluginId, regionId, record }) }] });
    }

    return rpcErr(body.id, -32601, `Unknown tool: ${name}`);
  }

  return rpcErr(body.id, -32601, `Method not found: ${body.method}`);
}
