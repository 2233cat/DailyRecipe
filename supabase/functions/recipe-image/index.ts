import { serve } from "https://deno.land/std@0.224.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "content-type",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
};

const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

function errorResponse(message: string, status: number) {
  return new Response(message, {
    status,
    headers: {
      ...corsHeaders,
      "Cache-Control": "no-store",
      "Content-Type": "text/plain; charset=utf-8",
    },
  });
}

function isAllowedImageHost(url: URL) {
  return url.hostname.endsWith(".douguo.net");
}

async function fetchAllowedImage(source: URL) {
  let current = source;
  for (let redirectCount = 0; redirectCount <= 3; redirectCount += 1) {
    current.protocol = "http:";
    const response = await fetch(current, {
      headers: { Accept: "image/*" },
      redirect: "manual",
    });

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get("location");
      if (!location) throw new Error("Image redirect is missing a location");
      const next = new URL(location, current);
      if (!isAllowedImageHost(next)) throw new Error("Image redirect host is not allowed");
      current = next;
      continue;
    }

    return response;
  }

  throw new Error("Image redirect limit exceeded");
}

serve(async (request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "GET") return errorResponse("Method not allowed", 405);

  const source = new URL(request.url).searchParams.get("source");
  if (!source) return errorResponse("Missing image source", 400);

  let target: URL;
  try {
    target = new URL(source);
  } catch {
    return errorResponse("Invalid image source", 400);
  }

  if (!isAllowedImageHost(target)) {
    return errorResponse("Image host is not allowed", 403);
  }

  // The source CDN serves valid images over HTTP but presents an invalid HTTPS certificate.
  const upstream = await fetchAllowedImage(target);
  if (!upstream.ok) return errorResponse("Image request failed", 502);

  const contentType = upstream.headers.get("content-type") ?? "";
  if (!contentType.startsWith("image/")) return errorResponse("Invalid image content", 502);

  const contentLength = Number(upstream.headers.get("content-length") ?? "0");
  if (contentLength > MAX_IMAGE_BYTES) return errorResponse("Image is too large", 413);

  const reader = upstream.body?.getReader();
  if (!reader) return errorResponse("Image body is unavailable", 502);
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    totalBytes += value.byteLength;
    if (totalBytes > MAX_IMAGE_BYTES) {
      await reader.cancel();
      return errorResponse("Image is too large", 413);
    }
    chunks.push(value);
  }

  return new Response(new Blob(chunks), {
    headers: {
      ...corsHeaders,
      "Cache-Control": "public, max-age=86400, s-maxage=604800",
      "Content-Type": contentType,
    },
  });
});
