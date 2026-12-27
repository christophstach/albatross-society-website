import type { StartRequestEvent } from "@solidjs/vite-plugin";
import type { ApiBinding } from "./env.ts";

/** A request event as the website Worker creates it, with a stand-in for the private API. */
export function apiEvent(
  request: Request,
  api?: ApiBinding["fetch"],
  env: Readonly<Record<string, unknown>> = {},
): StartRequestEvent {
  const bindings = { SITE_URL: "https://albatross-society.com", ...env };
  return {
    request: Object.assign(request, {
      runtime: { cloudflare: { env: api ? { ...bindings, API: { fetch: api } } : bindings } },
    }),
    locals: {},
    response: { headers: new Headers() },
  };
}
