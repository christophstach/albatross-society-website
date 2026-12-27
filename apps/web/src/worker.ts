import handler from "virtual:solid-ssr-handler";
import type { RuntimeEnvInput } from "./server/env.ts";

/** The deployed website. The private API Worker holds all stored data and credentials. */
export default {
  fetch(request: Request, env: RuntimeEnvInput): Promise<Response> {
    // The website handler only takes a request, so the bindings travel with it.
    return handler.fetch(Object.assign(request, { runtime: { cloudflare: { env } } }));
  },
};
