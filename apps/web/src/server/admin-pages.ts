import { CurrentAdminResponseSchema } from "@albatross/contracts/schemas";
import type { StartMiddleware, StartRequestEvent } from "@solidjs/vite-plugin";
import * as Schema from "effect/Schema";
import { inquiryQuery } from "../lib/inquiry-link.ts";
import { readFromApi } from "./api.ts";

const isCurrentAdmin = Schema.is(CurrentAdminResponseSchema);
const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

/** Asks the API about the visitor's session. Only an administrator it confirms counts as 200. */
async function sessionStatus(event: StartRequestEvent): Promise<number> {
  const { request } = event;
  const { origin } = new URL(request.url);
  if (!SAFE_METHODS.has(request.method) && request.headers.get("origin") !== origin) {
    return 403;
  }
  const cookie = request.headers.get("cookie");
  const answer = await readFromApi(event, "/api/auth/me", cookie ? { cookie } : {});
  if (!answer) return 503;
  return answer.status === 200 && !isCurrentAdmin(answer.body) ? 503 : answer.status;
}

/** Sends visitors without a confirmed administrator session to sign-in, before anything renders. */
export const protectAdminPages: StartMiddleware = async (event, next) => {
  const url = new URL(event.request.url);
  const path = url.pathname.replace(/\/+$/, "").toLowerCase();
  if (path !== "/admin" && !path.startsWith("/admin/")) return next();
  event.response.headers.set("Cache-Control", "no-store");
  if (path === "/admin/login") return next();

  const status = await sessionStatus(event);
  if (status === 200) return next();
  const query =
    status === 401
      ? path === "/admin/inquiries"
        ? inquiryQuery(url.search)
        : ""
      : status === 403
        ? "?error=unauthorized"
        : "?error=not_configured";
  return new Response(null, {
    status: 303,
    headers: { "Cache-Control": "no-store", Location: "/admin/login" + query },
  });
};
