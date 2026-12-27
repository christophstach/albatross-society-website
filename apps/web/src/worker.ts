import { withholdLibraryOutput } from "@albatross/observability";
import handler from "virtual:solid-ssr-handler";
import type { RuntimeEnvInput } from "./server/env.ts";
import { observeWebsite } from "./server/observe.ts";

withholdLibraryOutput();

/** The deployed website. The private API Worker holds all stored data and credentials. */
export default {
  fetch(request: Request, env: RuntimeEnvInput): Promise<Response> {
    return observeWebsite(request, env, async () =>
      // The website handler only takes a request, so the bindings travel with it.
      handler.fetch(Object.assign(request, { runtime: { cloudflare: { env } } })),
    );
  },
};
