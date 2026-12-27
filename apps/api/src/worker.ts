import type { ExecutionContext, ScheduledController } from "@cloudflare/workers-types";
import { handleApi } from "./server/api/router.ts";
import type { RuntimeEnvInput } from "./server/env.ts";
import { processDueNotifications } from "./server/notifications.ts";
import { isPreviewPath, renderPreview } from "./server/preview.ts";

/** The private API Worker. Only the website reaches it, through a service binding. */
export default {
  fetch(
    request: Request,
    env: RuntimeEnvInput,
    ctx: Pick<ExecutionContext, "waitUntil">,
  ): Promise<Response> {
    const { pathname } = new URL(request.url);
    if (isPreviewPath(pathname)) return renderPreview(pathname, env);
    return handleApi(request, env, (task) => ctx.waitUntil(task));
  },
  scheduled(_controller: ScheduledController, env: RuntimeEnvInput): Promise<void> {
    return processDueNotifications(env);
  },
};
