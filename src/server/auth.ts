import { Buffer } from "node:buffer";
import { createHash, timingSafeEqual } from "node:crypto";
import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { betterAuth } from "better-auth/minimal";
import { hashPassword, verifyPassword } from "better-auth/crypto";
import { and, eq, sql } from "drizzle-orm";
import type { StartMiddleware } from "@solidjs/vite-plugin";
import type { APIHandler } from "filesystem-routing/api";
import * as schema from "../db/auth.ts";
import { createDb, type AppDb } from "../db/client.ts";
import { approvedAdminEmails } from "./approved-admins.ts";
import { extractD1Binding, extractRuntimeEnv, getAuthConfig } from "./env.ts";

export interface AdminUser {
  readonly id: string;
  readonly email: string;
  readonly name: string;
  readonly avatarUrl: string | null;
}

type AuthEvent = { readonly request: Request };
const noStore = { "Cache-Control": "no-store" };

function failure(status: number, error: string) {
  return { ok: false, response: Response.json({ error }, { status, headers: noStore }) } as const;
}

function isAdmin(user: { email?: string; emailVerified?: boolean }, allowlist: readonly string[]) {
  return (
    user.emailVerified === true &&
    !!user.email &&
    approvedAdminEmails.includes(user.email.toLowerCase()) &&
    allowlist.includes(user.email.toLowerCase())
  );
}

// Only a digest of a random browser-generated credential is approved in GitHub.
// Keep ordinary Better Auth password hashes on their existing scrypt path.
const setupPrefix = "setup-v1:";
function activeSetup(hash: string) {
  const match = /^setup-v1:([1-9]\d{12}):([a-f0-9]{64})$/.exec(hash);
  const remaining = Number(match?.[1]) - Date.now();
  if (!match || remaining <= 0 || remaining > 15 * 60_000) return undefined;
  return { expiresAt: Number(match[1]), digest: match[2]! };
}

async function verifyCredential(input: { hash: string; password: string }) {
  if (!input.hash.startsWith(setupPrefix)) return verifyPassword(input);
  const setup = activeSetup(input.hash);
  if (!setup || !/^setup-v1:[a-f0-9]{64}$/.test(input.password)) return false;
  const digest = createHash("sha256").update(input.password).digest();
  return timingSafeEqual(digest, Buffer.from(setup.digest, "hex"));
}

// Resolve Worker bindings for this request only. D1 handles cannot be reused across requests.
function authContext(event: AuthEvent) {
  const { request } = event;
  const origin = new URL(request.url).origin;
  if (
    !["GET", "HEAD", "OPTIONS"].includes(request.method) &&
    request.headers.get("origin") !== origin
  ) {
    return failure(403, "Forbidden: invalid request origin");
  }
  const env = extractRuntimeEnv(event);
  const binding = extractD1Binding(env);
  if (!binding) return failure(503, "Database unavailable");
  const { betterAuthUrl, betterAuthSecret, adminEmails } = getAuthConfig(env);
  if (!betterAuthUrl || betterAuthSecret.length < 32 || !adminEmails.length) {
    return failure(503, "Admin authentication is not configured");
  }
  if (origin !== betterAuthUrl) return failure(403, "Forbidden: unexpected host");

  const db = createDb(binding);
  let verifiedHash: string | undefined;
  const auth = betterAuth({
    baseURL: betterAuthUrl,
    secret: betterAuthSecret,
    database: drizzleAdapter(db, { provider: "sqlite", schema, transaction: false }),
    emailAndPassword: {
      enabled: true,
      disableSignUp: true,
      requireEmailVerification: true,
      password: {
        hash: hashPassword,
        async verify(input) {
          const valid = await verifyCredential(input);
          if (valid) verifiedHash = input.hash;
          return valid;
        },
      },
    },
    advanced: { ipAddress: { ipAddressHeaders: ["cf-connecting-ip"] } },
    rateLimit: {
      enabled: true,
      storage: "database",
      customRules: { "/sign-in/email": { window: 60, max: 5 } },
    },
    databaseHooks: {
      session: {
        create: {
          async before(session) {
            const [user] = await db
              .select()
              .from(schema.user)
              .where(eq(schema.user.id, session.userId));
            if (!user || !isAdmin(user, adminEmails)) return false;
          },
        },
      },
    },
    session: { disableSessionRefresh: true },
    onAPIError: { errorURL: betterAuthUrl + "/admin/login" },
  });
  return { ok: true, db, auth, adminEmails, binding, verifiedHash: () => verifiedHash } as const;
}

// Read the session and credential together so a session revoked by a concurrent
// password update cannot be authorized by the newly cleared flag.
async function sessionCredential(db: AppDb, token: string) {
  const [credential] = await db
    .select({
      id: schema.account.id,
      mustChangePassword: schema.account.mustChangePassword,
      password: schema.account.password,
    })
    .from(schema.session)
    .innerJoin(
      schema.account,
      and(
        eq(schema.account.userId, schema.session.userId),
        eq(schema.account.providerId, "credential"),
        eq(schema.account.accountId, schema.session.userId),
      ),
    )
    .where(eq(schema.session.token, token));
  if (
    credential?.password?.startsWith(setupPrefix) &&
    (!credential.mustChangePassword || !activeSetup(credential.password))
  )
    return undefined;
  return credential;
}

async function adminSession(event: AuthEvent) {
  const ctx = authContext(event);
  if (!ctx.ok) return ctx;
  try {
    const session = await ctx.auth.api.getSession({ headers: event.request.headers });
    if (!session) return failure(401, "Unauthorized");
    const { user } = session;
    if (!isAdmin(user, ctx.adminEmails)) return failure(403, "Forbidden");
    const credential = await sessionCredential(ctx.db, session.session.token);
    if (!credential?.password) return failure(401, "Unauthorized");
    return { ok: true, ctx, user, session: session.session, credential } as const;
  } catch {
    return failure(503, "Session unavailable");
  }
}

export async function requireAdmin(
  event: AuthEvent,
): Promise<
  | { readonly ok: true; readonly user: AdminUser; readonly db: AppDb }
  | { readonly ok: false; readonly response: Response; readonly mustChangePassword?: boolean }
> {
  const result = await adminSession(event);
  if (!result.ok) return result;
  if (result.credential.mustChangePassword) {
    return {
      ok: false,
      mustChangePassword: true,
      response: Response.json(
        { code: "PASSWORD_CHANGE_REQUIRED" },
        { status: 403, headers: noStore },
      ),
    };
  }
  const { user, ctx } = result;
  return {
    ok: true,
    db: ctx.db,
    user: { id: user.id, email: user.email, name: user.name, avatarUrl: user.image ?? null },
  };
}

// Use the HTTP handler for Better Auth's D1-backed rate limit, and return only the cookie.
export const signIn: APIHandler = async (event) => {
  const ctx = authContext(event);
  if (!ctx.ok) return ctx.response;
  const response = await ctx.auth.handler(event.request);
  if (!response.ok) {
    if (response.status === 429) return failure(429, "Too many requests").response;
    if (response.status >= 500) return failure(503, "Sign-in unavailable").response;
    return failure(401, "Invalid email or password").response;
  }
  // A concurrent reset can finish while Better Auth is still checking the old
  // password. Never issue a cookie unless the verified hash is still current.
  const { token } = (await response.json()) as { token: string };
  const credential = await sessionCredential(ctx.db, token);
  if (!credential || credential.password !== ctx.verifiedHash()) {
    await ctx.db.delete(schema.session).where(eq(schema.session.token, token));
    return failure(401, "Invalid email or password").response;
  }
  const headers = new Headers(noStore);
  for (const cookie of response.headers.getSetCookie()) headers.append("Set-Cookie", cookie);
  return Response.json(
    { ok: true, mustChangePassword: credential.mustChangePassword },
    { headers },
  );
};

export const changePassword: APIHandler = async (event) => {
  const result = await adminSession(event);
  if (!result.ok) return result.response;
  const { ctx, user, credential, session } = result;
  if (!credential.mustChangePassword || !credential.password)
    return failure(403, "Forbidden").response;

  const body = (await event.request.json().catch(() => null)) as {
    currentPassword?: unknown;
    newPassword?: unknown;
  } | null;
  const { currentPassword, newPassword } = body ?? {};
  const normalized =
    typeof newPassword === "string" ? newPassword.normalize("NFKC").trim().toLowerCase() : "";
  if (
    typeof currentPassword !== "string" ||
    !currentPassword ||
    currentPassword.length > 128 ||
    typeof newPassword !== "string" ||
    newPassword.trim().length < 20 ||
    newPassword.length > 128 ||
    /[\r\n]/.test(newPassword) ||
    normalized === user.email.normalize("NFKC").trim().toLowerCase() ||
    normalized.startsWith(setupPrefix) ||
    currentPassword.normalize("NFKC") === newPassword.normalize("NFKC")
  )
    return failure(400, "Invalid password").response;

  try {
    // Limit expensive checks across all temporary sessions for the same account.
    const now = Date.now();
    const attempts = await ctx.db.run(sql`
      INSERT INTO auth_rate_limit (id, key, count, last_request)
      VALUES (${crypto.randomUUID()}, ${"password-change:" + user.id}, 1, ${now})
      ON CONFLICT(key) DO UPDATE SET
        count = CASE WHEN last_request <= ${now - 60_000} THEN 1 ELSE count + 1 END,
        last_request = excluded.last_request
      WHERE count < 5 OR last_request <= ${now - 60_000}
    `);
    if (!attempts.meta.changes) return failure(429, "Too many requests").response;
    if (!(await verifyCredential({ hash: credential.password, password: currentPassword }))) {
      return failure(400, "Invalid password").response;
    }
    const nextHash = await hashPassword(newPassword);
    const changedAt = Date.now();
    const expiresAt = credential.password.startsWith(setupPrefix)
      ? activeSetup(credential.password)?.expiresAt
      : null;
    if (expiresAt === undefined) return failure(401, "Unauthorized").response;
    // D1 executes the batch atomically. Check the original session and hash
    // again after scrypt so a concurrent reset, logout or expiry wins.
    const [updated] = await ctx.binding.batch([
      ctx.binding
        .prepare(`UPDATE auth_account SET password=?, must_change_password=0, updated_at=?
        WHERE id=? AND password=? AND must_change_password=1
        AND (? IS NULL OR ? > unixepoch('subsec') * 1000)
        AND EXISTS (SELECT 1 FROM auth_session WHERE id=? AND user_id=? AND expires_at>?)`)
        .bind(
          nextHash,
          changedAt,
          credential.id,
          credential.password,
          expiresAt,
          expiresAt,
          session.id,
          user.id,
          changedAt,
        ),
      ctx.binding
        .prepare(`DELETE FROM auth_session WHERE user_id=?
        AND EXISTS (SELECT 1 FROM auth_account WHERE id=? AND password=?)`)
        .bind(user.id, credential.id, nextHash),
    ]);
    if (!updated?.meta.changes) return failure(401, "Unauthorized").response;
    const { headers } = await ctx.auth.api.signOut({
      headers: event.request.headers,
      returnHeaders: true,
    });
    headers.set("Cache-Control", "no-store");
    return Response.json({ ok: true }, { headers });
  } catch {
    return failure(503, "Password change unavailable").response;
  }
};

export const signOut: APIHandler = async (event) => {
  const ctx = authContext(event);
  if (!ctx.ok) return ctx.response;
  const { headers } = await ctx.auth.api.signOut({
    headers: event.request.headers,
    returnHeaders: true,
  });
  headers.set("Cache-Control", "no-store");
  return Response.json({ ok: true, logoutUrl: "/admin/login" }, { headers });
};

export const protectAdminPages: StartMiddleware = async (event, next) => {
  const path = new URL(event.request.url).pathname.replace(/\/+$/, "").toLowerCase();
  if (path !== "/admin" && !path.startsWith("/admin/")) return next();
  event.response.headers.set("Cache-Control", "no-store");
  if (path === "/admin/login") return next();

  const result = await requireAdmin(event);
  if (result.ok) return next();
  const status = result.response.status;
  const error = result.mustChangePassword
    ? "?change=1"
    : status === 401
      ? ""
      : status === 403
        ? "?error=unauthorized"
        : "?error=not_configured";
  return new Response(null, {
    status: 303,
    headers: { ...noStore, Location: "/admin/login" + error },
  });
};
