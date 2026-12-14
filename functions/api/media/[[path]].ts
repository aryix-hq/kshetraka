interface R2ObjectBody {
  body: ReadableStream;
  httpMetadata?: { contentType?: string };
}

interface Env {
  MEDIA_BUCKET?: {
    get(key: string): Promise<R2ObjectBody | null>;
  };
}

export async function onRequestGet(context: {
  params: { path?: string[] | string };
  env: Env;
}): Promise<Response> {
  const raw = context.params.path;
  const key = Array.isArray(raw) ? raw.join("/") : String(raw || "");
  if (!key || !context.env.MEDIA_BUCKET) {
    return new Response("Not Found", { status: 404 });
  }

  const obj = await context.env.MEDIA_BUCKET.get(key);
  if (!obj) {
    return new Response("Not Found", { status: 404 });
  }

  return new Response(obj.body, {
    headers: {
      "Content-Type": obj.httpMetadata?.contentType || "application/octet-stream",
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff"
    }
  });
}
