export interface Env {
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

interface SearchEntry {
  id?: string;
  kind?: string;
  title: string;
  subtitle?: string;
  keywords?: string[];
  targetRegionId?: string;
  targetPluginId?: string;
}

const MAX_BODY_BYTES = 8192;

function rpcOk(id: string | number | null | undefined, result: unknown): Response {
  return new Response(JSON.stringify({ jsonrpc: "2.0", id: id ?? null, result }), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Access-Control-Allow-Origin": "*"
    }
  });
}

function rpcErr(
  id: string | number | null | undefined,
  code: number,
  message: string,
  status = 200
): Response {
  return new Response(
    JSON.stringify({ jsonrpc: "2.0", id: id ?? null, error: { code, message } }),
    {
      status,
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
        transport: "streamable-http",
        license: "CC BY 4.0",
        tools: [
          "list_layers",
          "search_india_atlas",
          "get_region_record",
          "get_era_snapshot",
          "rank_districts"
        ]
      }),
      {
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Access-Control-Allow-Origin": "*"
        }
      }
    );
  }

  if (request.method !== "POST") {
    return new Response("Method Not Allowed", { status: 405 });
  }

  const contentLength = Number(request.headers.get("content-length") ?? "0");
  if (contentLength > MAX_BODY_BYTES) {
    return rpcErr(null, -32600, "Payload exceeds 8 KB limit", 413);
  }

  let rawText: string;
  try {
    if (!request.body) {
      rawText = "";
    } else {
      const reader = request.body.getReader();
      const chunks: Uint8Array[] = [];
      let totalBytes = 0;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          totalBytes += value.byteLength;
          if (totalBytes > MAX_BODY_BYTES) {
            await reader.cancel().catch(() => {});
            return rpcErr(null, -32600, "Payload exceeds 8 KB limit", 413);
          }
          chunks.push(value);
        }
      }
      const combined = new Uint8Array(totalBytes);
      let offset = 0;
      for (const chunk of chunks) {
        combined.set(chunk, offset);
        offset += chunk.byteLength;
      }
      rawText = new TextDecoder().decode(combined);
    }
  } catch {
    return rpcErr(null, -32700, "Unable to read request body", 400);
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return rpcErr(null, -32700, "Parse error", 400);
  }

  // Reject JSON-RPC batch arrays to keep Worker CPU bounded
  if (Array.isArray(parsed) || typeof parsed !== "object" || parsed === null) {
    return rpcErr(null, -32600, "Invalid Request: expected a single JSON-RPC object", 400);
  }

  const body = parsed as JsonRpcRequest;
  if (body.jsonrpc !== "2.0" || typeof body.method !== "string") {
    return rpcErr(body.id, -32600, "Invalid Request: jsonrpc 2.0 and method required", 400);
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
          description:
            "List all active Kshetraka Atlas dataset plugins (culture, polities, rivers, elections, earth sciences).",
          inputSchema: { type: "object", properties: {} }
        },
        {
          name: "search_india_atlas",
          description:
            "Search districts, states, layers, and cultural/earth-science topics across India using the core atlas search index.",
          inputSchema: {
            type: "object",
            properties: {
              query: { type: "string", description: "Search keywords (e.g. 'Karnataka', 'Mysore', 'food')" },
              limit: { type: "number", description: "Max results to return (1–25, default 10)" }
            },
            required: ["query"]
          }
        },
        {
          name: "get_region_record",
          description:
            "Retrieve a dataset summary and district/state record for a specific pluginId and canonical regionId.",
          inputSchema: {
            type: "object",
            properties: {
              pluginId: { type: "string", description: "Plugin ID from list_layers (e.g. 'food', 'landmarks')" },
              regionId: { type: "string", description: "Canonical region ID (e.g. 'IN-29-572' for Bangalore)" }
            },
            required: ["pluginId", "regionId"]
          }
        },
        {
          name: "get_era_snapshot",
          description:
            "Retrieve a historical India polity snapshot (polities list, snapshotDate, eraLabel) for a milestone year (e.g. 1025, 1947, 1953, 1956, 2026).",
          inputSchema: {
            type: "object",
            properties: {
              year: { type: "number", description: "Milestone year from polities-* layers (e.g. 1953, 1956, 2026)" }
            },
            required: ["year"]
          }
        },
        {
          name: "rank_districts",
          description:
            "Rank states or categories by mapped district record count in any Kshetraka dataset plugin (e.g. 'gi-tags', 'unesco-heritage', 'temples-and-shrines', 'historic-battles', 'food').",
          inputSchema: {
            type: "object",
            properties: {
              pluginId: { type: "string", description: "Plugin ID from list_layers (e.g. 'gi-tags', 'food')" },
              groupBy: {
                type: "string",
                enum: ["state", "category"],
                description: "Group counts by state code or categoryId (default 'state')"
              },
              limit: { type: "number", description: "Max groups to return (1–36, default 10)" }
            },
            required: ["pluginId"]
          }
        }
      ]
    });
  }

const PROVENANCE_META = {
  dataVersion: "2026-12-27",
  geometryEpoch: "census-2011-641",
  license: "CC BY 4.0 (base boundaries: DataMeet CC BY 2.5 IN)",
  attributionUrl: "https://github.com/aryix-hq/kshetraka/blob/main/ATTRIBUTION.md",
  crosswalkUrl: "https://www.kshetraka.in/data/district-crosswalk.json"
};

  if (body.method === "tools/call") {
    const name = String(body.params?.name ?? "");
    const args = (body.params?.arguments ?? {}) as Record<string, unknown>;

    if (name === "list_layers") {
      const res = await env.ASSETS.fetch(new Request(`${origin}/data/plugins-catalog.json`));
      if (!res.ok) return rpcErr(body.id, -32603, "Catalog asset unavailable");
      const data = await res.json();
      return rpcOk(body.id, {
        content: [{ type: "text", text: JSON.stringify({ ...PROVENANCE_META, catalog: data }) }]
      });
    }

    if (name === "search_india_atlas") {
      const q = String(args.query ?? "").toLowerCase().trim();
      if (!q) return rpcErr(body.id, -32602, "query is required");
      const rawLimit = Number(args.limit ?? 10);
      const limit = Number.isFinite(rawLimit) ? Math.min(Math.max(Math.trunc(rawLimit), 1), 25) : 10;
      const res = await env.ASSETS.fetch(new Request(`${origin}/data/search-core.json`));
      if (!res.ok) return rpcErr(body.id, -32603, "Search index asset unavailable");
      const entries = (await res.json()) as SearchEntry[];
      const tokens = q.split(/\s+/).filter(Boolean);
      const hits = entries
        .filter((e) => {
          const hay = `${e.title} ${e.subtitle ?? ""} ${(e.keywords ?? []).join(" ")}`.toLowerCase();
          return tokens.every((tok) => hay.includes(tok));
        })
        .slice(0, limit);
      return rpcOk(body.id, {
        content: [{ type: "text", text: JSON.stringify({ ...PROVENANCE_META, query: q, results: hits }) }]
      });
    }

    if (name === "get_region_record") {
      const pluginId = String(args.pluginId ?? "").replace(/[^a-z0-9-]/g, "");
      const regionId = String(args.regionId ?? "").trim();
      if (!pluginId || !regionId) {
        return rpcErr(body.id, -32602, "pluginId and regionId are required");
      }
      if (!/^[A-Z]{2}-\d{2}(?:-\d{3})?$/.test(regionId)) {
        return rpcErr(body.id, -32602, "regionId must match IN-XX or IN-XX-XXX");
      }
      const res = await env.ASSETS.fetch(new Request(`${origin}/data/plugins/${pluginId}.json`));
      if (!res.ok) return rpcErr(body.id, -32602, `Unknown pluginId: ${pluginId}`);
      const dataset = (await res.json()) as {
        records?: Record<string, unknown>;
        stateDefaults?: Record<string, unknown>;
      };
      const stateCode = regionId.split("-").slice(0, 2).join("-");
      const isDistrictRecord = Boolean(dataset.records?.[regionId]);
      const record = dataset.records?.[regionId] ?? dataset.stateDefaults?.[stateCode] ?? null;
      return rpcOk(body.id, {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              ...PROVENANCE_META,
              pluginId,
              regionId,
              resolution: isDistrictRecord ? "district" : record ? "state-default" : "unmapped",
              record
            })
          }
        ]
      });
    }

    if (name === "get_era_snapshot") {
      const year = Math.trunc(Number(args.year));
      if (!Number.isFinite(year) || year < 300 || year > 2030) {
        return rpcErr(body.id, -32602, "year must be a valid milestone integer (300–2030)");
      }
      const res = await env.ASSETS.fetch(new Request(`${origin}/data/plugins/polities-${year}.json`));
      if (!res.ok) return rpcErr(body.id, -32602, `No polity snapshot available for year ${year}`);
      const dataset = (await res.json()) as {
        year?: number;
        snapshotDate?: string;
        eraLabel?: string;
        polities?: Record<string, unknown>;
        records?: Record<string, unknown>;
        stateDefaults?: Record<string, unknown>;
      };
      return rpcOk(body.id, {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              ...PROVENANCE_META,
              year: dataset.year ?? year,
              snapshotDate: dataset.snapshotDate ?? null,
              eraLabel: dataset.eraLabel ?? null,
              polityCount: Object.keys(dataset.polities ?? {}).length,
              districtOverrideCount: Object.keys(dataset.records ?? {}).length,
              stateDefaultCount: Object.keys(dataset.stateDefaults ?? {}).length,
              polities: dataset.polities ?? {}
            })
          }
        ]
      });
    }

    if (name === "rank_districts") {
      const pluginId = String(args.pluginId ?? "").replace(/[^a-z0-9-]/g, "");
      if (!pluginId) {
        return rpcErr(body.id, -32602, "pluginId is required");
      }
      const groupBy = args.groupBy === "category" ? "category" : "state";
      const rawLimit = Number(args.limit ?? 10);
      const limit = Number.isFinite(rawLimit) ? Math.min(Math.max(Math.trunc(rawLimit), 1), 36) : 10;
      const res = await env.ASSETS.fetch(new Request(`${origin}/data/plugins/${pluginId}.json`));
      if (!res.ok) return rpcErr(body.id, -32602, `Unknown pluginId: ${pluginId}`);
      const dataset = (await res.json()) as {
        records?: Record<string, unknown>;
      };
      const counts = new Map<string, number>();
      let totalDistricts = 0;
      for (const [rid, rec] of Object.entries(dataset.records ?? {})) {
        totalDistricts++;
        let key = rid.slice(0, 5);
        if (groupBy === "category" && rec && typeof rec === "object" && !Array.isArray(rec)) {
          key = String((rec as { categoryId?: string }).categoryId ?? "uncategorized");
        }
        counts.set(key, (counts.get(key) ?? 0) + 1);
      }
      const ranking = Array.from(counts.entries())
        .map(([key, count]) => ({ key, count }))
        .sort((a, b) => b.count - a.count || a.key.localeCompare(b.key))
        .slice(0, limit);
      return rpcOk(body.id, {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              ...PROVENANCE_META,
              pluginId,
              groupBy,
              totalDistricts,
              ranking
            })
          }
        ]
      });
    }

    return rpcErr(body.id, -32601, `Unknown tool: ${name}`);
  }

  return rpcErr(body.id, -32601, `Method not found: ${body.method}`);
}
