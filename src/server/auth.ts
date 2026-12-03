import { and, eq, gt, or } from "drizzle-orm";
import type { APIEvent } from "filesystem-routing/api";
import { createDb, type AppDb } from "../db/client.ts";
import { adminSessions, adminUsers } from "../db/schema.ts";
import { extractD1Binding, type RuntimeEnvInput } from "./env.ts";

export const SESSION_COOKIE_NAME = "albatross_admin_session";
export const OAUTH_COOKIE_NAME = "albatross_oauth_state";
export const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
export const OAUTH_STATE_TTL_SECONDS = 600;

const GOOGLE_AUTH_ENDPOINT = "https://accounts.google.com/o/oauth2/v2/auth";
const GOOGLE_TOKEN_ENDPOINT = "https://oauth2.googleapis.com/token";
const GOOGLE_USERINFO_ENDPOINT = "https://openidconnect.googleapis.com/v1/userinfo";

const SAFE_HTTP_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

export interface AdminUser {
  readonly id: string;
  readonly email: string;
  readonly name: string;
  readonly avatarUrl: string | null;
}

export interface AdminSessionResult {
  readonly sessionId: string;
  readonly expiresAt: Date;
  readonly user: AdminUser;
}

export interface CookieOptions {
  readonly httpOnly?: boolean;
  readonly sameSite?: "Lax" | "Strict" | "None";
  readonly path?: string;
  readonly maxAge?: number;
  readonly secure?: boolean;
}

export interface GoogleAuthUrlParams {
  readonly clientId: string;
  readonly redirectUri: string;
  readonly state: string;
  readonly codeChallenge: string;
}

export interface ExchangeGoogleCodeParams {
  readonly code: string;
  readonly codeVerifier: string;
  readonly clientId: string;
  readonly clientSecret: string;
  readonly redirectUri: string;
  readonly fetchFn?: typeof fetch;
}

export interface GoogleTokenResponse {
  readonly access_token: string;
  readonly token_type: string;
  readonly expires_in?: number;
  readonly scope?: string;
  readonly id_token?: string;
}

export interface GoogleUserInfo {
  readonly sub: string;
  readonly email: string;
  readonly email_verified: boolean;
  readonly name: string;
  readonly picture: string | null;
}

export interface UpsertAdminUserProfile {
  readonly email: string;
  readonly googleSub: string;
  readonly name: string;
  readonly avatarUrl: string | null;
}

function isRecord(value: unknown): value is RuntimeEnvInput {
  return typeof value === "object" && value !== null;
}

export function extractRuntimeEnv(event: APIEvent): RuntimeEnvInput | undefined {
  if (isRecord(event.env)) {
    return event.env;
  }

  const context = event.context;
  if (isRecord(context) && isRecord(context.cloudflare) && isRecord(context.cloudflare.env)) {
    return context.cloudflare.env;
  }

  return undefined;
}

export function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}

export function base64UrlToBytes(input: string): Uint8Array | null {
  try {
    const normalized = input.replaceAll("-", "+").replaceAll("_", "/");
    const padLength = (4 - (normalized.length % 4)) % 4;
    const padded = normalized + "=".repeat(padLength);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

export function encodeBase64UrlJson(value: unknown): string {
  const bytes = new TextEncoder().encode(JSON.stringify(value));
  return bytesToBase64Url(bytes);
}

export function decodeBase64UrlJson<T>(input: string): T | null {
  const bytes = base64UrlToBytes(input);
  if (!bytes) {
    return null;
  }

  try {
    const decoded = new TextDecoder().decode(bytes);
    return JSON.parse(decoded) as T;
  } catch {
    return null;
  }
}

export function generateRandomToken(bytes = 32): string {
  const buffer = new Uint8Array(bytes);
  crypto.getRandomValues(buffer);
  return bytesToBase64Url(buffer);
}

export async function sha256Hex(input: string): Promise<string> {
  const encoded = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest("SHA-256", encoded);
  const bytes = new Uint8Array(digest);
  let hex = "";
  for (const byte of bytes) {
    hex += byte.toString(16).padStart(2, "0");
  }
  return hex;
}

export async function createPkceChallenge(verifier: string): Promise<string> {
  const encoded = new TextEncoder().encode(verifier);
  const digest = await crypto.subtle.digest("SHA-256", encoded);
  return bytesToBase64Url(new Uint8Array(digest));
}

export function timingSafeEqualStrings(a: string, b: string): boolean {
  const aBytes = new TextEncoder().encode(a);
  const bBytes = new TextEncoder().encode(b);
  if (aBytes.length !== bBytes.length) {
    return false;
  }
  let diff = 0;
  for (let i = 0; i < aBytes.length; i += 1) {
    diff |= (aBytes[i] ?? 0) ^ (bBytes[i] ?? 0);
  }
  return diff === 0;
}

export function parseCookies(header: string | null | undefined): Record<string, string> {
  const cookies: Record<string, string> = {};
  if (!header) {
    return cookies;
  }

  for (const part of header.split(";")) {
    const trimmed = part.trim();
    if (!trimmed) {
      continue;
    }

    const eqIndex = trimmed.indexOf("=");
    if (eqIndex <= 0) {
      continue;
    }

    const name = trimmed.slice(0, eqIndex).trim();
    const rawValue = trimmed.slice(eqIndex + 1).trim();
    if (!name) {
      continue;
    }

    try {
      cookies[name] = decodeURIComponent(rawValue);
    } catch {
      cookies[name] = rawValue;
    }
  }

  return cookies;
}

export function serializeCookie(name: string, value: string, options: CookieOptions = {}): string {
  const segments: string[] = [`${name}=${encodeURIComponent(value)}`];

  if (options.path) {
    segments.push(`Path=${options.path}`);
  }
  if (options.maxAge !== undefined) {
    segments.push(`Max-Age=${Math.floor(options.maxAge)}`);
  }
  if (options.httpOnly) {
    segments.push("HttpOnly");
  }
  if (options.sameSite) {
    segments.push(`SameSite=${options.sameSite}`);
  }
  if (options.secure) {
    segments.push("Secure");
  }

  return segments.join("; ");
}

export function isHttpsRequest(request: Request): boolean {
  try {
    return new URL(request.url).protocol === "https:";
  } catch {
    return false;
  }
}

export function isAllowedAdminEmail(email: string, allowlist: readonly string[]): boolean {
  const normalized = email.trim().toLowerCase();
  if (!normalized) {
    return false;
  }

  return allowlist.some((entry) => entry.trim().toLowerCase() === normalized);
}

export function verifySameOrigin(request: Request): boolean {
  if (SAFE_HTTP_METHODS.has(request.method.toUpperCase())) {
    return true;
  }

  const originHeader = request.headers.get("origin");
  if (!originHeader) {
    return false;
  }

  try {
    const requestOrigin = new URL(request.url).origin;
    const headerOrigin = new URL(originHeader).origin;
    return headerOrigin === requestOrigin;
  } catch {
    return false;
  }
}

export async function createSession(
  db: AppDb,
  userId: string,
): Promise<{ readonly token: string; readonly expiresAt: Date }> {
  const token = generateRandomToken(32);
  const tokenHash = await sha256Hex(token);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SESSION_TTL_MS);

  await db.insert(adminSessions).values({
    id: crypto.randomUUID(),
    userId,
    tokenHash,
    expiresAt,
    createdAt: now,
  });

  return { token, expiresAt };
}

export async function getAdminSession(
  request: Request,
  db: AppDb,
): Promise<AdminSessionResult | null> {
  const cookies = parseCookies(request.headers.get("cookie"));
  const token = cookies[SESSION_COOKIE_NAME];
  if (!token) {
    return null;
  }

  const tokenHash = await sha256Hex(token);
  const now = new Date();

  const rows = await db
    .select({
      sessionId: adminSessions.id,
      expiresAt: adminSessions.expiresAt,
      userId: adminUsers.id,
      email: adminUsers.email,
      name: adminUsers.name,
      avatarUrl: adminUsers.avatarUrl,
    })
    .from(adminSessions)
    .innerJoin(adminUsers, eq(adminSessions.userId, adminUsers.id))
    .where(and(eq(adminSessions.tokenHash, tokenHash), gt(adminSessions.expiresAt, now)))
    .limit(1);

  const row = rows[0];
  if (!row || row.expiresAt.getTime() <= now.getTime()) {
    return null;
  }

  return {
    sessionId: row.sessionId,
    expiresAt: row.expiresAt,
    user: {
      id: row.userId,
      email: row.email,
      name: row.name,
      avatarUrl: row.avatarUrl,
    },
  };
}

export async function deleteSessionByToken(db: AppDb, token: string): Promise<void> {
  if (!token) {
    return;
  }

  const tokenHash = await sha256Hex(token);
  await db.delete(adminSessions).where(eq(adminSessions.tokenHash, tokenHash));
}

export async function upsertAdminUser(
  db: AppDb,
  profile: UpsertAdminUserProfile,
): Promise<AdminUser> {
  const email = profile.email.trim().toLowerCase();
  const name = profile.name.trim() || email;
  const now = new Date();

  const existingRows = await db
    .select({ id: adminUsers.id })
    .from(adminUsers)
    .where(or(eq(adminUsers.googleSub, profile.googleSub), eq(adminUsers.email, email)))
    .limit(1);

  const existing = existingRows[0];
  if (existing) {
    await db
      .update(adminUsers)
      .set({
        email,
        googleSub: profile.googleSub,
        name,
        avatarUrl: profile.avatarUrl,
        lastLoginAt: now,
      })
      .where(eq(adminUsers.id, existing.id));

    return {
      id: existing.id,
      email,
      name,
      avatarUrl: profile.avatarUrl,
    };
  }

  const id = crypto.randomUUID();
  await db.insert(adminUsers).values({
    id,
    email,
    googleSub: profile.googleSub,
    name,
    avatarUrl: profile.avatarUrl,
    lastLoginAt: now,
    createdAt: now,
  });

  return {
    id,
    email,
    name,
    avatarUrl: profile.avatarUrl,
  };
}

export async function requireAdmin(
  event: APIEvent,
): Promise<
  | { readonly ok: true; readonly user: AdminUser; readonly db: AppDb }
  | { readonly ok: false; readonly response: Response }
> {
  if (!verifySameOrigin(event.request)) {
    return {
      ok: false,
      response: Response.json(
        { error: "Forbidden: invalid request origin" },
        { status: 403, headers: { "Cache-Control": "no-store" } },
      ),
    };
  }

  const d1 = extractD1Binding(extractRuntimeEnv(event));
  if (!d1) {
    return {
      ok: false,
      response: Response.json(
        { error: "Database unavailable" },
        { status: 503, headers: { "Cache-Control": "no-store" } },
      ),
    };
  }

  const db = createDb(d1);
  const session = await getAdminSession(event.request, db);
  if (!session) {
    return {
      ok: false,
      response: Response.json(
        { error: "Unauthorized" },
        { status: 401, headers: { "Cache-Control": "no-store" } },
      ),
    };
  }

  return {
    ok: true,
    user: session.user,
    db,
  };
}

export function buildGoogleAuthUrl(params: GoogleAuthUrlParams): string {
  const url = new URL(GOOGLE_AUTH_ENDPOINT);
  url.searchParams.set("client_id", params.clientId);
  url.searchParams.set("redirect_uri", params.redirectUri);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", "openid email profile");
  url.searchParams.set("state", params.state);
  url.searchParams.set("code_challenge", params.codeChallenge);
  url.searchParams.set("code_challenge_method", "S256");
  url.searchParams.set("prompt", "select_account");
  return url.toString();
}

export async function exchangeGoogleCode(
  params: ExchangeGoogleCodeParams,
): Promise<GoogleTokenResponse> {
  const fetchFn = params.fetchFn ?? fetch;
  const body = new URLSearchParams({
    code: params.code,
    code_verifier: params.codeVerifier,
    client_id: params.clientId,
    client_secret: params.clientSecret,
    redirect_uri: params.redirectUri,
    grant_type: "authorization_code",
  });

  const response = await fetchFn(GOOGLE_TOKEN_ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Accept: "application/json",
    },
    body: body.toString(),
  });

  if (!response.ok) {
    throw new Error(`Google token exchange failed with status ${response.status}`);
  }

  const data: unknown = await response.json();
  if (!isRecord(data) || typeof data.access_token !== "string" || !data.access_token) {
    throw new Error("Google token response missing access_token");
  }

  return {
    access_token: data.access_token,
    token_type: typeof data.token_type === "string" ? data.token_type : "Bearer",
    expires_in: typeof data.expires_in === "number" ? data.expires_in : undefined,
    scope: typeof data.scope === "string" ? data.scope : undefined,
    id_token: typeof data.id_token === "string" ? data.id_token : undefined,
  };
}

export async function fetchGoogleUserInfo(
  accessToken: string,
  fetchFn: typeof fetch = fetch,
): Promise<GoogleUserInfo> {
  const response = await fetchFn(GOOGLE_USERINFO_ENDPOINT, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: "application/json",
    },
  });

  if (!response.ok) {
    throw new Error(`Google userinfo request failed with status ${response.status}`);
  }

  const data: unknown = await response.json();
  if (
    !isRecord(data) ||
    typeof data.sub !== "string" ||
    !data.sub ||
    typeof data.email !== "string" ||
    !data.email
  ) {
    throw new Error("Google userinfo response missing required fields");
  }

  const name =
    typeof data.name === "string" && data.name.trim().length > 0 ? data.name.trim() : data.email;
  const picture =
    typeof data.picture === "string" && data.picture.trim().length > 0 ? data.picture.trim() : null;

  return {
    sub: data.sub,
    email: data.email,
    email_verified: data.email_verified === true,
    name,
    picture,
  };
}
