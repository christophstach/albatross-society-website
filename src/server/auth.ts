import type { APIEvent } from "filesystem-routing/api";
import { createDb, type AppDb } from "../db/client.ts";
import { extractD1Binding, getAuthConfig, type RuntimeEnvInput } from "./env.ts";

export const CF_ACCESS_JWT_HEADER = "Cf-Access-Jwt-Assertion";
export const CF_ACCESS_COOKIE_NAME = "CF_Authorization";
export const CF_ACCESS_LOGOUT_URL = "/cdn-cgi/access/logout";
export const JWKS_CACHE_TTL_MS = 5 * 60 * 1000;
const NBF_CLOCK_SKEW_SECONDS = 60;

const SAFE_HTTP_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

export interface AdminUser {
  readonly id: string;
  readonly email: string;
  readonly name: string;
  readonly avatarUrl: string | null;
}

export interface CookieOptions {
  readonly httpOnly?: boolean;
  readonly sameSite?: "Lax" | "Strict" | "None";
  readonly path?: string;
  readonly maxAge?: number;
  readonly secure?: boolean;
}

export interface VerifyCloudflareAccessJwtParams {
  readonly token: string;
  readonly teamDomain: string;
  readonly aud: string;
  readonly fetchFn?: typeof fetch;
  readonly nowSeconds?: number;
}

export interface VerifiedCloudflareAccessClaims {
  readonly email: string;
  readonly sub: string;
  readonly name: string;
}

interface JwkWithKid extends JsonWebKey {
  readonly kid?: string;
}

interface JwksCacheEntry {
  readonly keys: readonly JwkWithKid[];
  readonly expiresAt: number;
}

interface JwtHeader {
  readonly alg?: unknown;
  readonly kid?: unknown;
}

interface JwtPayload {
  readonly iss?: unknown;
  readonly aud?: unknown;
  readonly exp?: unknown;
  readonly nbf?: unknown;
  readonly email?: unknown;
  readonly sub?: unknown;
  readonly name?: unknown;
}

const jwksCache = new Map<string, JwksCacheEntry>();

export function clearJwksCache(): void {
  jwksCache.clear();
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

export function base64UrlToBytes(input: string): Uint8Array<ArrayBuffer> | null {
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

export function isLocalhostRequest(request: Request): boolean {
  try {
    const hostname = new URL(request.url).hostname.toLowerCase();
    return hostname === "localhost" || hostname === "127.0.0.1";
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

export function extractCloudflareAccessJwt(request: Request): string | null {
  const headerToken = request.headers.get(CF_ACCESS_JWT_HEADER)?.trim();
  if (headerToken) {
    return headerToken;
  }

  const cookies = parseCookies(request.headers.get("cookie"));
  const cookieToken = cookies[CF_ACCESS_COOKIE_NAME]?.trim();
  return cookieToken || null;
}

function normalizeTeamDomain(teamDomain: string): string {
  return teamDomain
    .trim()
    .replace(/^https?:\/\//i, "")
    .replace(/\/+$/, "");
}

function matchesAudience(claimAud: unknown, expectedAud: string): boolean {
  if (typeof claimAud === "string") {
    return claimAud === expectedAud;
  }
  if (Array.isArray(claimAud)) {
    return claimAud.some((entry) => typeof entry === "string" && entry === expectedAud);
  }
  return false;
}

async function fetchJwksKeys(
  teamDomain: string,
  fetchFn: typeof fetch,
  forceRefresh: boolean,
): Promise<readonly JwkWithKid[] | null> {
  const cacheKey = teamDomain.toLowerCase();
  const nowMs = Date.now();

  if (!forceRefresh) {
    const cached = jwksCache.get(cacheKey);
    if (cached && cached.expiresAt > nowMs) {
      return cached.keys;
    }
  }

  const certsUrl = `https://${teamDomain}/cdn-cgi/access/certs`;
  const response = await fetchFn(certsUrl, {
    method: "GET",
    headers: { Accept: "application/json" },
  });

  if (!response.ok) {
    return null;
  }

  const data: unknown = await response.json();
  if (!isRecord(data) || !Array.isArray(data.keys)) {
    return null;
  }

  const keys = data.keys.filter((key): key is JwkWithKid => isRecord(key));
  jwksCache.set(cacheKey, {
    keys,
    expiresAt: nowMs + JWKS_CACHE_TTL_MS,
  });

  return keys;
}

async function findJwkByKid(
  teamDomain: string,
  kid: string,
  fetchFn: typeof fetch,
): Promise<JwkWithKid | null> {
  const keys = await fetchJwksKeys(teamDomain, fetchFn, false);
  const existing = keys?.find((key) => key.kid === kid);
  if (existing) {
    return existing;
  }

  const refreshedKeys = await fetchJwksKeys(teamDomain, fetchFn, true);
  return refreshedKeys?.find((key) => key.kid === kid) ?? null;
}

export async function verifyCloudflareAccessJwt(
  params: VerifyCloudflareAccessJwtParams,
): Promise<VerifiedCloudflareAccessClaims | null> {
  const normalizedDomain = normalizeTeamDomain(params.teamDomain);
  const expectedAud = params.aud.trim();
  if (!normalizedDomain || !expectedAud) {
    return null;
  }

  const parts = params.token.trim().split(".");
  if (parts.length !== 3) {
    return null;
  }

  const [headerB64, payloadB64, signatureB64] = parts;
  if (!headerB64 || !payloadB64 || !signatureB64) {
    return null;
  }

  const header = decodeBase64UrlJson<JwtHeader>(headerB64);
  if (
    !header ||
    !isRecord(header) ||
    header.alg !== "RS256" ||
    typeof header.kid !== "string" ||
    header.kid.trim().length === 0
  ) {
    return null;
  }

  const payload = decodeBase64UrlJson<JwtPayload>(payloadB64);
  if (!payload || !isRecord(payload)) {
    return null;
  }

  const expectedIss = `https://${normalizedDomain}`;
  if (payload.iss !== expectedIss) {
    return null;
  }

  if (!matchesAudience(payload.aud, expectedAud)) {
    return null;
  }

  const now = params.nowSeconds ?? Math.floor(Date.now() / 1000);
  if (typeof payload.exp !== "number" || !Number.isFinite(payload.exp) || payload.exp <= now) {
    return null;
  }

  if (payload.nbf !== undefined) {
    if (
      typeof payload.nbf !== "number" ||
      !Number.isFinite(payload.nbf) ||
      payload.nbf > now + NBF_CLOCK_SKEW_SECONDS
    ) {
      return null;
    }
  }

  const email = typeof payload.email === "string" ? payload.email.trim().toLowerCase() : "";
  if (!email) {
    return null;
  }

  const signatureBytes = base64UrlToBytes(signatureB64);
  if (!signatureBytes) {
    return null;
  }

  const fetchFn = params.fetchFn ?? fetch;

  try {
    const jwk = await findJwkByKid(normalizedDomain, header.kid, fetchFn);
    if (!jwk) {
      return null;
    }

    const publicKey = await crypto.subtle.importKey(
      "jwk",
      jwk,
      { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
      false,
      ["verify"],
    );

    const signingInput = new TextEncoder().encode(`${headerB64}.${payloadB64}`);
    const isValid = await crypto.subtle.verify(
      "RSASSA-PKCS1-v1_5",
      publicKey,
      signatureBytes,
      signingInput,
    );

    if (!isValid) {
      return null;
    }
  } catch {
    return null;
  }

  const sub =
    typeof payload.sub === "string" && payload.sub.trim().length > 0 ? payload.sub.trim() : email;
  const name =
    typeof payload.name === "string" && payload.name.trim().length > 0
      ? payload.name.trim()
      : email;

  return {
    email,
    sub,
    name,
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

  const runtimeEnv = extractRuntimeEnv(event);
  const d1 = extractD1Binding(runtimeEnv);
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
  const authConfig = getAuthConfig(runtimeEnv);
  const hasTeamDomain = Boolean(authConfig.cfAccessTeamDomain);
  const hasAud = Boolean(authConfig.cfAccessAud);

  if (!hasTeamDomain && !hasAud) {
    if (isLocalhostRequest(event.request)) {
      return {
        ok: true,
        user: {
          id: "dev-local",
          email: authConfig.devAdminEmail || "admin@localhost",
          name: "Local Dev Admin",
          avatarUrl: null,
        },
        db,
      };
    }

    return {
      ok: false,
      response: Response.json(
        { error: "Cloudflare Access is not configured" },
        { status: 503, headers: { "Cache-Control": "no-store" } },
      ),
    };
  }

  if (!authConfig.cfAccessTeamDomain || !authConfig.cfAccessAud) {
    return {
      ok: false,
      response: Response.json(
        { error: "Cloudflare Access is not configured" },
        { status: 503, headers: { "Cache-Control": "no-store" } },
      ),
    };
  }

  const token = extractCloudflareAccessJwt(event.request);
  if (!token) {
    return {
      ok: false,
      response: Response.json(
        { error: "Unauthorized" },
        { status: 401, headers: { "Cache-Control": "no-store" } },
      ),
    };
  }

  const claims = await verifyCloudflareAccessJwt({
    token,
    teamDomain: authConfig.cfAccessTeamDomain,
    aud: authConfig.cfAccessAud,
  });

  if (!claims) {
    return {
      ok: false,
      response: Response.json(
        { error: "Unauthorized" },
        { status: 401, headers: { "Cache-Control": "no-store" } },
      ),
    };
  }

  if (
    authConfig.adminEmails.length > 0 &&
    !isAllowedAdminEmail(claims.email, authConfig.adminEmails)
  ) {
    return {
      ok: false,
      response: Response.json(
        { error: "Forbidden: account is not authorized" },
        { status: 403, headers: { "Cache-Control": "no-store" } },
      ),
    };
  }

  return {
    ok: true,
    user: {
      id: claims.sub,
      email: claims.email,
      name: claims.name,
      avatarUrl: null,
    },
    db,
  };
}
