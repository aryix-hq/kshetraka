import { onRequest as handleMcp, type Env as McpEnv } from "./api/mcp";
import { onRequestGet as handleMedia } from "./api/media/[[path]]";

interface R2ObjectBody {
  body: ReadableStream;
  httpMetadata?: { contentType?: string };
}

export interface WorkerEnv extends McpEnv {
  MEDIA_BUCKET?: {
    get(key: string): Promise<R2ObjectBody | null>;
  };
}

export default {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    const url = new URL(request.url);
    const pathname = url.pathname.replace(/\/+$/, "") || "/";

    if (pathname === "/api/mcp") {
      return handleMcp({ request, env });
    }

    if (pathname.startsWith("/api/media/") && request.method === "GET") {
      const rest = pathname.slice("/api/media/".length);
      return handleMedia({
        params: { path: rest ? rest.split("/") : [] },
        env
      });
    }

    return env.ASSETS.fetch(request);
  }
};
