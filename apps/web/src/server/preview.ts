import { isValidMediaKey } from "@albatross/contracts/limits";
import type { StartMiddleware } from "@solidjs/vite-plugin";
import { forwardToApi } from "./api.ts";
import { extractRuntimeEnv, getSiteUrl } from "./env.ts";

const COVER_PATH = /^\/images\/og\/covers\/(across-iberia|journeys)-v1\/([^/]+)\.jpg$/;

/** Shared links show an uploaded cover. Without one, they show the site's static image. */
export const servePreview: StartMiddleware = async (event, next) => {
  const [, page, key] = COVER_PATH.exec(new URL(event.request.url).pathname) ?? [];
  if (!key || !isValidMediaKey(key)) return next();

  const cover = await forwardToApi(event);
  if (cover?.ok) return cover;
  // Release the refused answer, so its stream does not stay open.
  await cover?.body?.cancel();

  const env = extractRuntimeEnv(event);
  const fallback = new URL(`/images/og/${page}-v1.jpg`, getSiteUrl(env));
  const assets = env?.ASSETS as { fetch?: (request: Request) => Promise<Response> } | undefined;
  const image = await (assets?.fetch ? assets.fetch(new Request(fallback)) : fetch(fallback));
  // The security middleware adds headers, which a fetched response does not allow.
  return new Response(image.body, image);
};
