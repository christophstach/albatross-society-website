import type { ExecutionContext, ScheduledController } from "@cloudflare/workers-types";
import handler from "virtual:solid-ssr-handler";
import type { RuntimeEnvInput } from "./server/env.ts";
import { processDueNotifications } from "./server/notifications.ts";

/** The deployed Worker: the website's own handler plus scheduled notification recovery. */
export default {
  fetch(request: Request, _env: unknown, ctx: ExecutionContext): Promise<Response> {
    // The website handler only takes a request, so background work travels with it.
    const waitUntil = (task: Promise<unknown>) => ctx.waitUntil(task);
    return handler.fetch(Object.assign(request, { waitUntil }));
  },
  scheduled(_controller: ScheduledController, env: RuntimeEnvInput): Promise<void> {
    return processDueNotifications(env);
  },
};
