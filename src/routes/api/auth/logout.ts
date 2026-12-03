import type { APIHandler } from "filesystem-routing/api";
import { createDb } from "../../../db/client.ts";
import {
  SESSION_COOKIE_NAME,
  deleteSessionByToken,
  extractRuntimeEnv,
  isHttpsRequest,
  parseCookies,
  serializeCookie,
  verifySameOrigin,
} from "../../../server/auth.ts";
import { extractD1Binding } from "../../../server/env.ts";

export const POST: APIHandler = async (event) => {
  if (!verifySameOrigin(event.request)) {
    return Response.json(
      { error: "Forbidden: invalid request origin" },
      { status: 403, headers: { "Cache-Control": "no-store" } },
    );
  }

  const cookies = parseCookies(event.request.headers.get("cookie"));
  const token = cookies[SESSION_COOKIE_NAME];

  if (token) {
    const d1 = extractD1Binding(extractRuntimeEnv(event));
    if (d1) {
      await deleteSessionByToken(createDb(d1), token);
    }
  }

  const clearedCookie = serializeCookie(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "Lax",
    path: "/",
    maxAge: 0,
    secure: isHttpsRequest(event.request),
  });

  return Response.json(
    { ok: true },
    {
      status: 200,
      headers: {
        "Set-Cookie": clearedCookie,
        "Cache-Control": "no-store",
      },
    },
  );
};
