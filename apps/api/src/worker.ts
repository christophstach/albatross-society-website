import { describeApiRequest, observe, withholdLibraryOutput } from "@albatross/observability";
import type { ExecutionContext, ScheduledController } from "@cloudflare/workers-types";
import { handleApi } from "./server/api/router.ts";
import type { RuntimeEnvInput } from "./server/env.ts";
import { processDueNotifications } from "./server/notifications.ts";
import { isPreviewPath, renderPreview } from "./server/preview.ts";

withholdLibraryOutput();

const PREVIEW = { operation: "renderPreview", route: "/images/og/covers/:page/:key" };

/** The private API Worker. Only the website reaches it, through a service binding. */
export default {
  fetch(
    request: Request,
    env: RuntimeEnvInput,
    ctx: Pick<ExecutionContext, "waitUntil">,
  ): Promise<Response> {
    const { pathname } = new URL(request.url);
    const isPreview = isPreviewPath(pathname);
    return observe(
      {
        kind: "request",
        service: "api",
        stage: env.VITE_DEPLOY_STAGE,
        ...describeApiRequest(request.method, pathname),
        ...(isPreview ? PREVIEW : {}),
        traceparent: request.headers.get("traceparent"),
      },
      () =>
        isPreview
          ? renderPreview(pathname, env)
          : handleApi(request, env, (task) => ctx.waitUntil(task)),
    );
  },
  scheduled(_controller: ScheduledController, env: RuntimeEnvInput): Promise<void> {
    return observe(
      {
        kind: "job",
        service: "api",
        stage: env.VITE_DEPLOY_STAGE,
        operation: "processDueNotifications",
      },
      () => processDueNotifications(env),
    );
  },
};
