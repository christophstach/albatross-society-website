import type { APIHandler } from "filesystem-routing/api";
import {
  OAUTH_COOKIE_NAME,
  OAUTH_STATE_TTL_SECONDS,
  buildGoogleAuthUrl,
  createPkceChallenge,
  encodeBase64UrlJson,
  extractRuntimeEnv,
  generateRandomToken,
  isHttpsRequest,
  serializeCookie,
} from "../../../server/auth.ts";
import { getAuthConfig } from "../../../server/env.ts";

export const GET: APIHandler = async (event) => {
  const authConfig = getAuthConfig(extractRuntimeEnv(event));
  if (!authConfig.googleClientId || !authConfig.googleClientSecret) {
    return new Response(null, {
      status: 302,
      headers: {
        Location: "/admin/login?error=not_configured",
        "Cache-Control": "no-store",
      },
    });
  }

  const state = generateRandomToken(32);
  const codeVerifier = generateRandomToken(32);
  const codeChallenge = await createPkceChallenge(codeVerifier);
  const redirectUri = new URL("/api/auth/callback", event.request.url).toString();

  const authUrl = buildGoogleAuthUrl({
    clientId: authConfig.googleClientId,
    redirectUri,
    state,
    codeChallenge,
  });

  const cookieValue = encodeBase64UrlJson({ state, codeVerifier });
  const cookieHeader = serializeCookie(OAUTH_COOKIE_NAME, cookieValue, {
    httpOnly: true,
    sameSite: "Lax",
    path: "/api/auth",
    maxAge: OAUTH_STATE_TTL_SECONDS,
    secure: isHttpsRequest(event.request),
  });

  return new Response(null, {
    status: 302,
    headers: {
      Location: authUrl,
      "Set-Cookie": cookieHeader,
      "Cache-Control": "no-store",
    },
  });
};
