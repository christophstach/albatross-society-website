import type { APIHandler } from "filesystem-routing/api";
import { createDb } from "../../../db/client.ts";
import {
  OAUTH_COOKIE_NAME,
  SESSION_COOKIE_NAME,
  SESSION_TTL_MS,
  createSession,
  decodeBase64UrlJson,
  exchangeGoogleCode,
  extractRuntimeEnv,
  fetchGoogleUserInfo,
  isAllowedAdminEmail,
  isHttpsRequest,
  parseCookies,
  serializeCookie,
  timingSafeEqualStrings,
  upsertAdminUser,
} from "../../../server/auth.ts";
import { extractD1Binding, getAuthConfig } from "../../../server/env.ts";

interface OAuthStatePayload {
  readonly state?: unknown;
  readonly codeVerifier?: unknown;
}

function clearOAuthStateCookie(request: Request): string {
  return serializeCookie(OAUTH_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "Lax",
    path: "/api/auth",
    maxAge: 0,
    secure: isHttpsRequest(request),
  });
}

function redirectToLogin(request: Request, error: string): Response {
  const headers = new Headers({
    Location: `/admin/login?error=${encodeURIComponent(error)}`,
    "Cache-Control": "no-store",
  });
  headers.append("Set-Cookie", clearOAuthStateCookie(request));
  return new Response(null, { status: 302, headers });
}

export const GET: APIHandler = async (event) => {
  const url = new URL(event.request.url);
  if (url.searchParams.get("error")) {
    return redirectToLogin(event.request, "oauth_failed");
  }

  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const cookies = parseCookies(event.request.headers.get("cookie"));
  const rawStateCookie = cookies[OAUTH_COOKIE_NAME];
  const parsedState = rawStateCookie
    ? decodeBase64UrlJson<OAuthStatePayload>(rawStateCookie)
    : null;

  if (
    !code ||
    !state ||
    !parsedState ||
    typeof parsedState.state !== "string" ||
    typeof parsedState.codeVerifier !== "string" ||
    !parsedState.state ||
    !parsedState.codeVerifier ||
    !timingSafeEqualStrings(parsedState.state, state)
  ) {
    return redirectToLogin(event.request, "invalid_state");
  }

  const runtimeEnv = extractRuntimeEnv(event);
  const authConfig = getAuthConfig(runtimeEnv);
  if (!authConfig.googleClientId || !authConfig.googleClientSecret) {
    return redirectToLogin(event.request, "oauth_failed");
  }

  const d1 = extractD1Binding(runtimeEnv);
  if (!d1) {
    return redirectToLogin(event.request, "db_unavailable");
  }

  const redirectUri = new URL("/api/auth/callback", event.request.url).toString();

  let userInfo;
  try {
    const tokenResponse = await exchangeGoogleCode({
      code,
      codeVerifier: parsedState.codeVerifier,
      clientId: authConfig.googleClientId,
      clientSecret: authConfig.googleClientSecret,
      redirectUri,
    });
    userInfo = await fetchGoogleUserInfo(tokenResponse.access_token);
  } catch {
    return redirectToLogin(event.request, "oauth_failed");
  }

  if (!userInfo.email_verified || !isAllowedAdminEmail(userInfo.email, authConfig.adminEmails)) {
    return redirectToLogin(event.request, "unauthorized");
  }

  const db = createDb(d1);
  const adminUser = await upsertAdminUser(db, {
    email: userInfo.email,
    googleSub: userInfo.sub,
    name: userInfo.name,
    avatarUrl: userInfo.picture,
  });
  const session = await createSession(db, adminUser.id);

  const sessionCookie = serializeCookie(SESSION_COOKIE_NAME, session.token, {
    httpOnly: true,
    sameSite: "Lax",
    path: "/",
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
    secure: isHttpsRequest(event.request),
  });

  const headers = new Headers({
    Location: "/admin",
    "Cache-Control": "no-store",
  });
  headers.append("Set-Cookie", clearOAuthStateCookie(event.request));
  headers.append("Set-Cookie", sessionCookie);

  return new Response(null, { status: 302, headers });
};
