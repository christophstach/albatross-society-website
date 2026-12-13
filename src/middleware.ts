import type { StartMiddleware } from "@solidjs/vite-plugin";
import { createAPIHandler } from "filesystem-routing/api";
import routes from "virtual:file-routes";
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

export default [
  securityHeadersMiddleware,
  protectAdminPages,
  createAPIHandler(routes),
] satisfies StartMiddleware[];
