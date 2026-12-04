import type { APIHandler } from "filesystem-routing/api";
import {
  CF_ACCESS_COOKIE_NAME,
  CF_ACCESS_LOGOUT_URL,
  extractRuntimeEnv,
  isHttpsRequest,
  isLocalhostRequest,
  serializeCookie,
  verifySameOrigin,
} from "../../../server/auth.ts";
import { getAuthConfig } from "../../../server/env.ts";

export const POST: APIHandler = async (event) => {
  if (!verifySameOrigin(event.request)) {
    return Response.json(
      { error: "Forbidden: invalid request origin" },
      { status: 403, headers: { "Cache-Control": "no-store" } },
    );
  }

  const authConfig = getAuthConfig(extractRuntimeEnv(event));
  const isLocalWithoutAccess =
    !authConfig.cfAccessTeamDomain && !authConfig.cfAccessAud && isLocalhostRequest(event.request);

  const logoutUrl = isLocalWithoutAccess ? "/admin/login" : CF_ACCESS_LOGOUT_URL;

  const headers: Record<string, string> = {
    "Cache-Control": "no-store",
  };

  if (isLocalWithoutAccess) {
    headers["Set-Cookie"] = serializeCookie(CF_ACCESS_COOKIE_NAME, "", {
      httpOnly: true,
      sameSite: "Lax",
      path: "/",
      maxAge: 0,
      secure: isHttpsRequest(event.request),
    });
  }

  return Response.json(
    { ok: true, logoutUrl },
    {
      status: 200,
      headers,
    },
  );
};
