import { CurrentAdminResponseSchema, type AdminUser } from "@albatross/contracts/schemas";
import type { StartMiddleware, StartRequestEvent } from "@solidjs/vite-plugin";
import * as Schema from "effect/Schema";
import { inquiryQuery } from "../lib/inquiry-link.ts";
import { readFromApi } from "./api.ts";

const isCurrentAdmin = Schema.is(CurrentAdminResponseSchema);
const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

/** The administrator that the API confirms, or the status that explains why there is none. */
async function confirmSession(event: StartRequestEvent): Promise<AdminUser | number> {
  const { request } = event;
  const { origin } = new URL(request.url);
  if (!SAFE_METHODS.has(request.method) && request.headers.get("origin") !== origin) {
    return 403;
  }
  const cookie = request.headers.get("cookie");
  const answer = await readFromApi(event, "/api/auth/me", cookie ? { cookie } : {});
  if (!answer) return 503;
  if (answer.status !== 200) return answer.status;
  return isCurrentAdmin(answer.body) ? answer.body.user : 503;
}

/** Sends visitors without a confirmed administrator session to sign-in, before anything renders. */
export const protectAdminPages: StartMiddleware = async (event, next) => {
  const url = new URL(event.request.url);
  const path = url.pathname.replace(/\/+$/, "").toLowerCase();
  if (path !== "/admin" && !path.startsWith("/admin/")) return next();
  event.response.headers.set("Cache-Control", "no-store");
  if (path === "/admin/login") return next();

  const session = await confirmSession(event);
  if (typeof session !== "number") {
    event.locals.adminUser = session;
    return next();
  }
  const query =
    session === 401
      ? path === "/admin/inquiries"
        ? inquiryQuery(url.search)
        : ""
      : session === 403
        ? "?error=unauthorized"
        : "?error=not_configured";
  return new Response(null, {
    status: 303,
    headers: { "Cache-Control": "no-store", Location: "/admin/login" + query },
  });
};
