import { extractImagesBinding, extractR2Binding, type RuntimeEnvInput } from "./env.ts";
import { getMediaObject, isValidMediaKey } from "./media.ts";

const COVER_PATH = /^\/images\/og\/covers\/(?:across-iberia|journeys)-v1\/([^/]+)\.jpg$/;

export function isPreviewPath(pathname: string): boolean {
  return pathname.startsWith("/images/og/covers/");
}

/**
 * Renders a fixed-size preview image from an uploaded cover. Any problem answers 404, and the
 * website then sends its own static image.
 */
export async function renderPreview(pathname: string, env: RuntimeEnvInput): Promise<Response> {
  const key = COVER_PATH.exec(pathname)?.[1];
  const images = extractImagesBinding(env);
  if (key && isValidMediaKey(key) && images) {
    try {
      const object = await getMediaObject(extractR2Binding(env), key);
      const stream = object && new Response(object.body).body;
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
    } catch {
      // Missing or undecodable covers must not break social previews.
    }
  }
  return Response.json(
    { error: "Not found" },
    { status: 404, headers: { "Cache-Control": "no-store" } },
  );
}
