// @vitest-environment node

import { readFileSync } from "node:fs";
import { DatabaseSync, type SQLInputValue } from "node:sqlite";

import { afterEach, vi, beforeEach, describe, expect, it } from "vitest";
import { GET as callback } from "./api/routes/auth/callback/google.ts";
import { POST as logout } from "./api/routes/auth/logout.ts";
import { GET as me } from "./api/routes/auth/me.ts";
import { POST as signIn } from "./api/routes/auth/sign-in/google.ts";
import { approvedAdminEmails } from "./approved-admins.ts";
import { protectAdminPages, requireAdmin } from "./auth.ts";

const origin = "https://example.com";
const email = approvedAdminEmails[0]!;

const secret = crypto.randomUUID();
let db: DatabaseSync;

// Execute the actual Drizzle queries against the migrated SQLite schema, through D1's statement API.
const DB = {
  async batch(statements: { run: () => Promise<unknown> }[]) {
    db.exec("BEGIN");
    try {
      const results = await Promise.all(statements.map((statement) => statement.run()));
      db.exec("COMMIT");
      return results;
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  },
  prepare(sql: string) {
    const statement = db.prepare(sql);
    return {
      bind(...values: SQLInputValue[]) {
        return {
          async raw() {
            return statement.all(...values).map((row) => Object.values(row));
          },
          async all() {
            return { results: statement.all(...values) };
          },
          async run() {
            return { success: true, meta: statement.run(...values) };
          },
        };
      },
    };
  },
};
const env = {
  DB,
  BETTER_AUTH_URL: origin,
  BETTER_AUTH_SECRET: secret,
  ADMIN_EMAILS: approvedAdminEmails.join(","),
  GOOGLE_CLIENT_ID: "test-client",
  GOOGLE_CLIENT_SECRET: crypto.randomUUID(),
};

function event(path: string, init: RequestInit = {}, bindings: Record<string, unknown> = env) {
  const request = Object.assign(new Request(origin + path, init), {
    runtime: { cloudflare: { env: bindings } },
  });
  return { request, locals: {}, response: { headers: new Headers() } };
}

function page(path: string, cookie = "") {
  return protectAdminPages(
    event(path, { headers: { cookie } }) as Parameters<typeof protectAdminPages>[0],
    async () => new Response("rendered"),
  );
}

beforeEach(() => {
  db = new DatabaseSync(":memory:");
  for (const name of ["0003_better_auth", "0004_first_login", "0005_google_only_auth"]) {
    db.exec(readFileSync(new URL("../../drizzle/" + name + ".sql", import.meta.url), "utf8"));
  }
});
afterEach(() => {
  vi.unstubAllGlobals();
  db.close();
});

async function start(bindings = env, query = "") {
  return (await signIn(
    event(
      "/api/auth/sign-in/google" + query,
      {
        method: "POST",
        headers: { origin, "CF-Connecting-IP": "192.0.2.1" },
      },
      bindings,
    ),
  )) as Response;
}

// Mock only Google's server-side token response. Better Auth handles state, cookies and storage.
async function login(
  address = email,
  verified = true,
  bindings = env,
  cancelled = false,
  query = "",
) {
  const started = await start(bindings, query);
  expect(started.status).toBe(200);
  const url = new URL((await started.json()).url);
  expect(url.origin).toBe("https://accounts.google.com");
  expect(url.searchParams.get("redirect_uri")).toBe(origin + "/api/auth/callback/google");
  const state = url.searchParams.get("state")!;
  const cookie = started.headers
    .getSetCookie()
    .map((c) => c.split(";")[0])
    .join("; ");
  const profile = { sub: "google-user", name: "Editor", email: address, email_verified: verified };
  vi.stubGlobal("fetch", async (input: Request | string | URL) => {
    expect(input instanceof Request ? input.url : String(input)).toBe(
      "https://oauth2.googleapis.com/token",
    );
    return Response.json({
      access_token: "test",
      token_type: "Bearer",
      expires_in: 3600,
      id_token: "e30." + Buffer.from(JSON.stringify(profile)).toString("base64url") + ".test",
    });
  });
  const params = new URLSearchParams(
    cancelled ? { state, error: "access_denied" } : { state, code: "test" },
  );
  return (await callback(
    event(
      "/api/auth/callback/google?" + params.toString(),
      { headers: { cookie, "CF-Connecting-IP": "192.0.2.1" } },
      bindings,
    ),
  )) as Response;
}

async function sessionCookie(address = email) {
  const response = await login(address);
  expect(response.headers.get("Location")).toBe("/admin");
  const cookie = response.headers.getSetCookie().find((c) => c.includes("session_token="))!;
  expect(cookie).toMatch(/HttpOnly/i);
  expect(cookie).toMatch(/Secure/i);
  return cookie.split(";")[0]!;
}

describe("Google admin authentication", () => {
  it.each(approvedAdminEmails)(
    "creates a single account and allows repeat sign-in for admin %#",
    async (address) => {
      await sessionCookie(address);
      await sessionCookie(address);
      expect(db.prepare("SELECT email FROM auth_user").all()).toEqual([{ email: address }]);
      expect(
        db
          .prepare("SELECT provider_id, access_token, refresh_token, id_token FROM auth_account")
          .all(),
      ).toEqual([
        { provider_id: "google", access_token: null, refresh_token: null, id_token: null },
      ]);
    },
  );

  it.each([
    [email, false, env.ADMIN_EMAILS],
    [email, true, approvedAdminEmails[1]!],
    ["unapproved@example.com", true, "unapproved@example.com"],
  ] as const)(
    "rejects an ineligible profile before provisioning (case %#)",
    async (address, verified, emails) => {
      const response = await login(address, verified, { ...env, ADMIN_EMAILS: emails });
      expect(response.headers.get("Location")).toBe("/admin/login?error=unauthorized");
      for (const table of ["auth_user", "auth_account", "auth_session"])
        expect(db.prepare("SELECT count(*) AS n FROM " + table).get()?.n).toBe(0);
    },
  );

  it("handles cancellation without creating a user", async () => {
    expect((await login(email, true, env, true)).headers.get("Location")).toContain(
      "error=access_denied",
    );
    expect(db.prepare("SELECT count(*) AS n FROM auth_user").get()?.n).toBe(0);
  });

  it("limits repeated OAuth starts", async () => {
    // Complete each D1 counter update before the next request.
    for (let i = 0; i < 5; i++) {
      // oxlint-disable-next-line no-await-in-loop
      expect((await start()).status).toBe(200);
    }
    expect((await start()).status).toBe(429);
  });

  it("denies missing bindings, unconfigured localhost and unexpected origins", async () => {
    const missingDb = await requireAdmin(event("/api/auth/me", {}, {}));
    expect(missingDb).toMatchObject({ ok: false, response: { status: 503 } });
    const local = { request: new Request("http://localhost/admin"), env: { DB } };
    expect(await requireAdmin(local)).toMatchObject({ ok: false, response: { status: 503 } });
  });

  it.each([new Headers(), new Headers({ origin: "https://other.example.com" })])(
    "rejects unsafe mutations with missing or foreign origin",
    async (headers) => {
      const mutation = event("/api/admin/journeys", { method: "POST", headers });
      expect(await requireAdmin(mutation)).toMatchObject({ ok: false, response: { status: 403 } });
      expect(await signIn(mutation)).toMatchObject({ status: 403 });
      expect(await logout(mutation)).toMatchObject({ status: 403 });
    },
  );

  it("returns to the requested inquiry through Google sign-in", async () => {
    const query = "?inquiry=inq-1";
    expect((await page("/admin/inquiries" + query)).headers.get("Location")).toBe(
      "/admin/login" + query,
    );
    expect((await login(email, true, env, false, query)).headers.get("Location")).toBe(
      "/admin/inquiries" + query,
    );
  });

  it("ignores external redirect targets", async () => {
    expect(
      (await login(email, true, env, false, "?inquiry=//example.org")).headers.get("Location"),
    ).toBe("/admin");
  });

  it("protects the first admin render and leaves the login and public pages accessible", async () => {
    expect((await page("/admin")).headers.get("Location")).toBe("/admin/login");
    expect((await page("/admin/journeys/")).status).toBe(303);
    expect((await page("/admin/login")).status).toBe(200);
    expect((await page("/")).status).toBe(200);
    expect(await me(event("/api/auth/me"))).toMatchObject({ status: 401 });
  });

  it("persists a session, authorizes admin pages and APIs, then revokes it on logout", async () => {
    const cookie = await sessionCookie();
    expect((await page("/admin", cookie)).status).toBe(200);
    const current = event("/api/auth/me", { headers: { cookie } });
    const response = (await me(current)) as Response;
    expect(await response.json()).toEqual({
      user: { id: expect.any(String), email, name: "Editor", avatarUrl: null },
    });
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    const result = (await logout(
      event("/api/auth/logout", { method: "POST", headers: { origin, cookie } }),
    )) as Response;
    expect(await result.json()).toEqual({ ok: true, logoutUrl: "/admin/login" });
    expect(result.headers.get("Set-Cookie")).toMatch(/Max-Age=0/i);
    expect(await me(current)).toMatchObject({ status: 401 });
  });

  it("denies a removed admin at sign-in and on every existing session", async () => {
    const cookie = await sessionCookie();
    const removed = { ...env, ADMIN_EMAILS: "other@example.com" };
    expect(await me(event("/api/auth/me", { headers: { cookie } }, removed))).toMatchObject({
      status: 403,
    });
    expect((await login(email, true, removed)).headers.get("Location")).toContain("unauthorized");
    expect(db.prepare("SELECT count(*) AS n FROM auth_session").get()?.n).toBe(1);
  });

  it("rejects expired sessions and unverified users", async () => {
    const cookie = await sessionCookie();
    db.exec("UPDATE auth_session SET expires_at=1");
    expect(await me(event("/api/auth/me", { headers: { cookie } }))).toMatchObject({ status: 401 });
    db.exec("UPDATE auth_user SET email_verified=0");
    expect((await login(email, false)).headers.get("Location")).toContain("unauthorized");
  });
});
