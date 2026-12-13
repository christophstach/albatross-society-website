// @vitest-environment node
import { readFileSync } from "node:fs";
import { DatabaseSync, type SQLInputValue } from "node:sqlite";
import { hashPassword } from "better-auth/crypto";
import { afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { POST as logout } from "../routes/api/auth/logout.ts";
import { GET as me } from "../routes/api/auth/me.ts";
import { POST as signIn } from "../routes/api/auth/sign-in/email.ts";
import { protectAdminPages, requireAdmin } from "./auth.ts";

const origin = "https://example.com";
const email = "editor@example.com";
const password = crypto.randomUUID();
const secret = crypto.randomUUID();
let db: DatabaseSync;
let hash: string;

// Execute the actual Drizzle queries against the migrated SQLite schema, through D1's statement API.
const DB = {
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
const env = { DB, BETTER_AUTH_URL: origin, BETTER_AUTH_SECRET: secret, ADMIN_EMAILS: email };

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

async function login(inputPassword: string = password, bindings = env): Promise<Response> {
  return (await signIn(
    event(
      "/api/auth/sign-in/email",
      {
        method: "POST",
        headers: { origin, "Content-Type": "application/json", "CF-Connecting-IP": "192.0.2.1" },
        body: JSON.stringify({ email, password: inputPassword }),
      },
      bindings,
    ),
  )) as Response;
}

async function sessionCookie() {
  const response = await login();
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ ok: true });
  const cookie = response.headers.get("Set-Cookie")!;
  expect(cookie).toMatch(/HttpOnly/i);
  expect(cookie).toMatch(/Secure/i);
  return cookie.split(";")[0]!;
}

beforeAll(async () => {
  hash = await hashPassword(password);
});
beforeEach(() => {
  db = new DatabaseSync(":memory:");
  db.exec(readFileSync(new URL("../../drizzle/0003_better_auth.sql", import.meta.url), "utf8"));
  db.exec(
    "INSERT INTO auth_user (id, name, email, email_verified, created_at, updated_at) VALUES ('u','Editor','editor@example.com',1,0,0)",
  );
  db.prepare(
    "INSERT INTO auth_account (id, user_id, account_id, provider_id, password, created_at, updated_at) VALUES ('a','u','u','credential',?,0,0)",
  ).run(hash);
});
afterEach(() => db.close());

describe("admin authentication", () => {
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
      expect(await logout(mutation)).toMatchObject({ status: 403 });
    },
  );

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
      user: { id: "u", email, name: "Editor", avatarUrl: null },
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
    expect((await login(password, removed)).status).toBe(401);
    expect(db.prepare("SELECT count(*) AS n FROM auth_session").get()?.n).toBe(1);
  });

  it("rejects expired sessions and unverified users", async () => {
    const cookie = await sessionCookie();
    db.exec("UPDATE auth_session SET expires_at=1");
    expect(await me(event("/api/auth/me", { headers: { cookie } }))).toMatchObject({ status: 401 });
    db.exec("UPDATE auth_user SET email_verified=0");
    expect((await login()).status).toBe(401);
  });

  it("limits unsuccessful password submissions across requests", async () => {
    const failures = await Promise.all(Array.from({ length: 5 }, () => login("wrong-password")));
    expect(failures.map((response) => response.status)).toEqual([401, 401, 401, 401, 401]);
    expect((await login()).status).toBe(429);
  });
});
