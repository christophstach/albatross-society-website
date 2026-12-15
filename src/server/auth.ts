import { inquiryQuery } from "../lib/inquiry-link.ts";
import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { betterAuth } from "better-auth/minimal";
import { eq } from "drizzle-orm";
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
  const { betterAuthUrl, betterAuthSecret, googleClientId, googleClientSecret, adminEmails } =
    getAuthConfig(env);
  if (
    !betterAuthUrl ||
    betterAuthSecret.length < 32 ||
    !googleClientId ||
    !googleClientSecret ||
    !adminEmails.length
  ) {
    return failure(503, "Admin authentication is not configured");
  }
  if (origin !== betterAuthUrl) return failure(403, "Forbidden: unexpected host");

  const db = createDb(binding);
  let googleEmail: string | undefined;
  const auth = betterAuth({
    baseURL: betterAuthUrl,
    secret: betterAuthSecret,
    database: drizzleAdapter(db, { provider: "sqlite", schema, transaction: false }),
    socialProviders: {
      google: {
        clientId: googleClientId,
        clientSecret: googleClientSecret,
        prompt: "select_account",
        mapProfileToUser(profile) {
          // Check the current Google identity even for a previously approved account.
          if (
            !isAdmin({ email: profile.email, emailVerified: profile.email_verified }, adminEmails)
          ) {
            return { email: "" };
          }
          googleEmail = profile.email.toLowerCase();
          return { email: googleEmail };
        },
      },
    },
    account: { accountLinking: { enabled: false }, updateAccountOnSignIn: false },
    advanced: { ipAddress: { ipAddressHeaders: ["cf-connecting-ip"] } },
    rateLimit: {
      enabled: true,
      storage: "database",
      customRules: { "/sign-in/social": { window: 60, max: 5 } },
    },
    databaseHooks: {
      account: {
        create: {
          async before(account) {
            if (account.providerId !== "google" || !googleEmail) return false;
            // Admin sessions only need the Google subject, never Google API access.
            return {
              data: {
                ...account,
                accessToken: null,
                refreshToken: null,
                idToken: null,
                accessTokenExpiresAt: null,
                refreshTokenExpiresAt: null,
              },
            };
          },
        },
      },
      user: {
        create: {
          async before(user) {
            if (user.email !== googleEmail || !isAdmin(user, adminEmails)) return false;
          },
        },
      },
      session: {
        create: {
          async before(session) {
            const [user] = await db
              .select()
              .from(schema.user)
              .where(eq(schema.user.id, session.userId));
            if (!user || user.email !== googleEmail || !isAdmin(user, adminEmails)) return false;
          },
        },
      },
    },
    session: { disableSessionRefresh: true },
    onAPIError: { errorURL: betterAuthUrl + "/admin/login" },
  });
  return { ok: true, db, auth, adminEmails } as const;
}

export async function requireAdmin(
  event: AuthEvent,
): Promise<
  | { readonly ok: true; readonly user: AdminUser; readonly db: AppDb }
  | { readonly ok: false; readonly response: Response }
> {
  const ctx = authContext(event);
  if (!ctx.ok) return ctx;
  try {
    const session = await ctx.auth.api.getSession({ headers: event.request.headers });
    if (!session) return failure(401, "Unauthorized");
    const { user } = session;
    if (!isAdmin(user, ctx.adminEmails)) return failure(403, "Forbidden");
    return {
      ok: true,
      db: ctx.db,
      user: { id: user.id, email: user.email, name: user.name, avatarUrl: user.image ?? null },
    };
  } catch {
    return failure(503, "Session unavailable");
  }
}

// Keep Better Auth's HTTP rate limits and state cookies. Only allow the fixed Google flow.
export const signIn: APIHandler = async (event) => {
  const ctx = authContext(event);
  if (!ctx.ok) return ctx.response;
  const inquiry = inquiryQuery(new URL(event.request.url).search);
  const headers = new Headers(event.request.headers);
  headers.delete("content-length");
  headers.set("Content-Type", "application/json");
  const response = await ctx.auth.handler(
    new Request(new URL("/api/auth/sign-in/social", event.request.url), {
      method: "POST",
      headers,
      body: JSON.stringify({
        provider: "google",
        callbackURL: inquiry ? "/admin/inquiries" + inquiry : "/admin",
        errorCallbackURL: "/admin/login",
        disableRedirect: true,
      }),
    }),
  );
  response.headers.set("Cache-Control", "no-store");
  return response;
};

export const googleCallback: APIHandler = async (event) => {
  const ctx = authContext(event);
  if (!ctx.ok) return ctx.response;
  const response = await ctx.auth.handler(event.request);
  const location = response.headers.get("Location");
  if (
    location &&
    new URL(location, event.request.url).searchParams.get("error") === "email_not_found"
  ) {
    response.headers.set("Location", "/admin/login?error=unauthorized");
  }
  response.headers.set("Cache-Control", "no-store");
  return response;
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
  const error =
    status === 401
      ? path === "/admin/inquiries"
        ? inquiryQuery(new URL(event.request.url).search)
        : ""
      : status === 403
        ? "?error=unauthorized"
        : "?error=not_configured";
  return new Response(null, {
    status: 303,
    headers: { ...noStore, Location: "/admin/login" + error },
  });
};
