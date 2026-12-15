import type { StartMiddleware } from "@solidjs/vite-plugin";
import { extractImagesBinding, extractR2Binding, extractRuntimeEnv, getSiteUrl } from "./env";
import { getMediaObject, isValidMediaKey } from "./media";

// Serve a fixed-size derivative separately from normal, format-negotiated site images.
export const servePreview: StartMiddleware = async (event, next) => {
  const url = new URL(event.request.url);
  const match = /^\/images\/og\/covers\/(across-iberia|journeys)-v1\/([^/]+)\.jpg$/.exec(
    url.pathname,
  );
  const key = match?.[2];
  if (!key || !isValidMediaKey(key)) return next();
  const env = extractRuntimeEnv(event);
  const images = extractImagesBinding(env);
  if (images) {
    try {
      const object = await getMediaObject(extractR2Binding(env), key);
      if (object) {
        const stream = new Response(object.body).body;
        if (stream) {
          const output = await images
            .input(stream as unknown as Parameters<typeof images.input>[0])
            .transform({ width: 1200, height: 630, fit: "cover" })
            .output({ format: "image/jpeg", quality: 78 });
          const bytes = await output.response().arrayBuffer();
          if (bytes.byteLength > 0 && bytes.byteLength < 600000) {
            return new Response(bytes, {
              headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=86400" },
            });
          }
        }
      }
    } catch {
      // Missing or undecodable covers must not break social previews.
    }
  }
  const fallback = new URL(`/images/og/${match?.[1]}-v1.jpg`, getSiteUrl(env));
  const assets = env?.ASSETS as { fetch?: (request: Request) => Promise<Response> } | undefined;
  if (assets?.fetch) return assets.fetch(new Request(fallback));
  return fetch(fallback);
};
