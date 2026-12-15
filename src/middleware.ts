import type { StartMiddleware } from "@solidjs/vite-plugin";
import { createAPIHandler } from "filesystem-routing/api";
import routes from "virtual:file-routes";
import { createDb } from "./db/client";
import { stripLocalePrefix } from "./i18n/config";
import { extractD1Binding, extractRuntimeEnv } from "./server/env";
import { listPublicJourneys } from "./server/journeys";
import { servePreview } from "./server/preview";
import { protectAdminPages } from "./server/auth.ts";

const SECURITY_HEADERS: ReadonlyArray<readonly [string, string]> = [
  ["X-Content-Type-Options", "nosniff"],
  ["Referrer-Policy", "strict-origin-when-cross-origin"],
  ["X-Frame-Options", "SAMEORIGIN"],
];

const securityHeadersMiddleware: StartMiddleware = async (event, next) => {
  if (import.meta.env.VITE_DEPLOY_STAGE === "staging") {
    event.response.headers.set("X-Robots-Tag", "noindex, nofollow");
  }
  for (const [name, value] of SECURITY_HEADERS) {
    if (!event.response.headers.has(name)) {
      event.response.headers.set(name, value);
    }
  }
  return next();
};

const loadJourneys: StartMiddleware = async (event, next) => {
  const path = stripLocalePrefix(new URL(event.request.url).pathname);
  if (path === "/" || path === "/journeys" || path.startsWith("/journeys/")) {
    const binding = extractD1Binding(extractRuntimeEnv(event));
    if (binding) event.locals.publicJourneys = await listPublicJourneys(createDb(binding));
  }
  return next();
};
export default [
  securityHeadersMiddleware,
  protectAdminPages,
  servePreview,
  loadJourneys,
  createAPIHandler(routes),
] satisfies StartMiddleware[];
