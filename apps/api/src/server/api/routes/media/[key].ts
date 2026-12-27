import type { APIHandler } from "../../types.ts";
import { extractImagesBinding, extractR2Binding, extractRuntimeEnv } from "../../../env.ts";
import {
  buildTransformedEtag,
  getMediaObject,
  isValidMediaKey,
  parseImageTransformParams,
  type ImageTransformParams,
  type MediaObjectResult,
} from "../../../media.ts";

const IMMUTABLE_CACHE_CONTROL = "public, max-age=31536000, immutable";

function toReadableStream(body: MediaObjectResult["body"]): ReadableStream<Uint8Array> {
  if (body instanceof ArrayBuffer) {
    return new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new Uint8Array(body));
        controller.close();
      },
    });
  }
  return body as ReadableStream<Uint8Array>;
}

function getDefaultEdgeCache(): Cache | undefined {
  const cacheStorage = (globalThis as { readonly caches?: { readonly default?: Cache } }).caches;
  return cacheStorage?.default;
}

function buildEdgeCacheRequest(requestUrl: URL, params: ImageTransformParams): Request {
  const cacheUrl = new URL(requestUrl.origin + requestUrl.pathname);
  if (params.width !== undefined) {
    cacheUrl.searchParams.set("w", String(params.width));
  }
  cacheUrl.searchParams.set("q", String(params.quality));
  cacheUrl.searchParams.set("f", params.format.slice("image/".length));
  return new Request(cacheUrl.toString(), { method: "GET" });
}

function rawMediaResponse(object: MediaObjectResult, ifNoneMatch: string | null): Response {
  const headers = new Headers({
    "Content-Type": object.contentType,
    "Cache-Control": IMMUTABLE_CACHE_CONTROL,
    "X-Content-Type-Options": "nosniff",
    ETag: object.etag,
  });

  if (ifNoneMatch && ifNoneMatch === object.etag) {
    return new Response(null, { status: 304, headers });
  }

  return new Response(object.body, {
    status: 200,
    headers,
  });
}

export const GET: APIHandler = async (event) => {
  const key = event.params?.key?.trim() ?? "";
  if (!key || !isValidMediaKey(key)) {
    return Response.json(
      { error: "Invalid media key." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const requestUrl = new URL(event.request.url);
  const ifNoneMatch = event.request.headers.get("if-none-match");
  const runtimeEnv = extractRuntimeEnv(event);
  const bucket = extractR2Binding(runtimeEnv);
  const images = extractImagesBinding(runtimeEnv);
  const transformParams = parseImageTransformParams(
    requestUrl,
    event.request.headers.get("accept"),
  );

  const edgeCache = transformParams && images ? getDefaultEdgeCache() : undefined;
  const cacheRequest =
    transformParams && edgeCache ? buildEdgeCacheRequest(requestUrl, transformParams) : undefined;

  if (edgeCache && cacheRequest) {
    try {
      const cached = await edgeCache.match(cacheRequest);
      if (cached) {
        const cachedEtag = cached.headers.get("etag");
        if (ifNoneMatch && cachedEtag && ifNoneMatch === cachedEtag) {
          return new Response(null, { status: 304, headers: cached.headers });
        }
        // Edge cache headers are immutable. Let middleware add headers without copying the stream.
        return new Response(cached.body, cached);
      }
    } catch {
      // Ignore edge cache read failures and continue to origin.
    }
  }

  const object = await getMediaObject(bucket, key);
  if (!object) {
    return Response.json(
      { error: "Media object not found." },
      { status: 404, headers: { "Cache-Control": "no-store" } },
    );
  }

  if (!transformParams || !images) {
    return rawMediaResponse(object, ifNoneMatch);
  }

  const variantEtag = buildTransformedEtag(object.etag, transformParams);
  if (ifNoneMatch && ifNoneMatch === variantEtag) {
    const notModifiedHeaders = new Headers({
      "Content-Type": transformParams.format,
      "Cache-Control": IMMUTABLE_CACHE_CONTROL,
      "X-Content-Type-Options": "nosniff",
      ETag: variantEtag,
    });
    if (transformParams.negotiatedFormat) {
      notModifiedHeaders.set("Vary", "Accept");
    }
    return new Response(null, { status: 304, headers: notModifiedHeaders });
  }

  try {
    let pipeline = images.input(
      toReadableStream(object.body) as unknown as Parameters<typeof images.input>[0],
    );
    if (transformParams.width !== undefined) {
      pipeline = pipeline.transform({
        width: transformParams.width,
        fit: "scale-down",
      });
    }

    const transformed = await pipeline.output({
      format: transformParams.format,
      quality: transformParams.quality,
    });

    const headers = new Headers({
      "Content-Type": transformed.contentType(),
      "Cache-Control": IMMUTABLE_CACHE_CONTROL,
      "X-Content-Type-Options": "nosniff",
      ETag: variantEtag,
    });
    if (transformParams.negotiatedFormat) {
      headers.set("Vary", "Accept");
    }

    const response = transformed.response({
      headers: headers as unknown as NonNullable<
        NonNullable<Parameters<typeof transformed.response>[0]>["headers"]
      >,
    }) as unknown as Response;
    if (edgeCache && cacheRequest) {
      const cachePut = edgeCache.put(cacheRequest, response.clone()).catch(() => {});
      const ctx = (
        event as {
          readonly context?: {
            readonly cloudflare?: {
              readonly context?: { readonly waitUntil?: (p: Promise<unknown>) => void };
            };
          };
        }
      ).context?.cloudflare?.context;
      if (ctx && typeof ctx.waitUntil === "function") {
        ctx.waitUntil(cachePut);
      } else {
        await cachePut;
      }
    }

    return response;
  } catch {
    // Re-fetch from R2 if the first stream was partially consumed before transformation failed.
    const fallbackObject =
      object.body instanceof ArrayBuffer ? object : await getMediaObject(bucket, key);
    if (!fallbackObject) {
      return Response.json(
        { error: "Media object not found." },
        { status: 404, headers: { "Cache-Control": "no-store" } },
      );
    }
    return rawMediaResponse(fallbackObject, ifNoneMatch);
  }
};
