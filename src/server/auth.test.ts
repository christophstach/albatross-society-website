// @vitest-environment node
import { createHash, randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { DatabaseSync, type SQLInputValue } from "node:sqlite";
import { hashPassword } from "better-auth/crypto";
import { afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { POST as changePassword } from "../routes/api/auth/change-password.ts";
import { POST as logout } from "../routes/api/auth/logout.ts";
import { GET as me } from "../routes/api/auth/me.ts";
import { POST as signIn } from "../routes/api/auth/sign-in/email.ts";
import { approvedAdminEmails } from "./approved-admins.ts";
import { protectAdminPages, requireAdmin } from "./auth.ts";

const origin = "https://example.com";
const email = approvedAdminEmails[0]!;
const password = crypto.randomUUID();
const secret = crypto.randomUUID();
let db: DatabaseSync;
let hash: string;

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

async function login(
  inputPassword: string = password,
  bindings = env,
  inputEmail = email,
): Promise<Response> {
  return (await signIn(
    event(
      "/api/auth/sign-in/email",
      {
        method: "POST",
        headers: { origin, "Content-Type": "application/json", "CF-Connecting-IP": "192.0.2.1" },
        body: JSON.stringify({ email: inputEmail, password: inputPassword }),
      },
      bindings,
    ),
  )) as Response;
}

async function change(
  cookie: string,
  currentPassword: string,
  newPassword: string,
  bindings = env,
): Promise<Response> {
  return (await changePassword(
    event(
      "/api/auth/change-password",
      {
        method: "POST",
        headers: { origin, cookie, "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      },
      bindings,
    ),
  )) as Response;
}

async function sessionCookie(mustChangePassword = false, inputPassword: string = password) {
  const response = await login(inputPassword);
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ ok: true, mustChangePassword });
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
  db.prepare(
    "INSERT INTO auth_user (id, name, email, email_verified, created_at, updated_at) VALUES ('u','Editor',?,1,0,0)",
  ).run(email);
  db.prepare(
    "INSERT INTO auth_account (id, user_id, account_id, provider_id, password, created_at, updated_at) VALUES ('a','u','u','credential',?,0,0)",
  ).run(hash);
  db.exec(readFileSync(new URL("../../drizzle/0004_first_login.sql", import.meta.url), "utf8"));
});
afterEach(() => db.close());

function approveBrowser(expiresAt = Date.now() + 15 * 60_000) {
  const proof = "setup-v1:" + randomBytes(32).toString("hex");
  const digest = createHash("sha256").update(proof).digest("hex");
  db.prepare("UPDATE auth_account SET password=?").run(`setup-v1:${expiresAt}:${digest}`);
  return { proof, digest };
}

describe("admin browser approval", () => {
  it("rejects the email and public approval digest as credentials", async () => {
    const { digest } = approveBrowser();
    const attempts = await Promise.all(
      [email, digest, "setup-v1:" + digest].map((value) => login(value)),
    );
    for (const response of attempts) {
      expect(response.status).toBe(401);
      expect(response.headers.has("Set-Cookie")).toBe(false);
    }
  });

  it("only lets the approved browser choose a password once and then requires a fresh login", async () => {
    const { proof, digest } = approveBrowser();
    const cookie = await sessionCookie(true, proof);
    expect(await requireAdmin(event("/api/auth/me", { headers: { cookie } }))).toMatchObject({
      ok: false,
      mustChangePassword: true,
    });
    const next = crypto.randomUUID();
    expect((await change(cookie, email, next)).status).toBe(400);
    expect((await change(cookie, proof, "  " + email.toUpperCase() + " ")).status).toBe(400);
    expect((await change(cookie, proof, "setup-v1:" + digest)).status).toBe(400);
    expect((await change(cookie, proof, next)).status).toBe(200);
    expect((await change(cookie, proof, next)).status).toBe(401);
    expect((await login(proof)).status).toBe(401);
    const freshCookie = await sessionCookie(false, next);
    expect((await page("/admin", freshCookie)).status).toBe(200);
  });

  it.each([-1, 16 * 60_000, NaN])(
    "rejects an invalid approval lifetime of %s ms",
    async (duration) => {
      const { proof } = approveBrowser(Date.now() + duration);
      expect((await login(proof)).status).toBe(401);
      expect(db.prepare("SELECT count(*) AS n FROM auth_session").get()?.n).toBe(0);
    },
  );

  it("disallows a browser credential with the password change flag cleared", async () => {
    const { proof } = approveBrowser();
    const cookie = await sessionCookie(true, proof);
    db.exec("UPDATE auth_account SET must_change_password=0");
    expect((await change(cookie, proof, crypto.randomUUID())).status).toBe(401);
    expect((await login(proof)).status).toBe(401);
    expect((await page("/admin", cookie)).status).toBe(303);
  });

  it("expires the pending session along with its browser approval", async () => {
    const { proof, digest } = approveBrowser();
    const cookie = await sessionCookie(true, proof);
    db.prepare("UPDATE auth_account SET password=?").run(`setup-v1:${Date.now() - 1}:${digest}`);
    expect((await change(cookie, proof, crypto.randomUUID())).status).toBe(401);
    expect((await page("/admin", cookie)).headers.get("Location")).toBe("/admin/login");
  });
});

describe("admin authentication", () => {
  it("restricts pre-migration passwords until changed, then requires fresh sign-in on every device", async () => {
    const cookie = await sessionCookie(true);
    const second = await sessionCookie(true);
    const nextPassword = crypto.randomUUID();
    const pending = (await me(event("/api/auth/me", { headers: { cookie } }))) as Response;
    expect(pending.status).toBe(403);
    expect(await pending.json()).toEqual({ code: "PASSWORD_CHANGE_REQUIRED" });
    expect((await page("/admin/inquiries", cookie)).headers.get("Location")).toBe(
      "/admin/login?change=1",
    );
    expect(
      await requireAdmin(
        event("/api/admin/journeys", { method: "POST", headers: { cookie, origin } }),
      ),
    ).toMatchObject({ ok: false, response: { status: 403 } });
    expect((await change(cookie, password, password)).status).toBe(400);
    expect((await change(cookie, password, "short")).status).toBe(400);
    expect((await change(cookie, password, "x".repeat(129))).status).toBe(400);
    expect((await change(cookie, password, nextPassword + "\n")).status).toBe(400);
    expect((await change(cookie, "wrong", nextPassword)).status).toBe(400);
    const result = await change(cookie, password, nextPassword);
    expect(result.status).toBe(200);
    expect(result.headers.get("Set-Cookie")).toMatch(/Max-Age=0/i);
    expect(result.headers.get("Cache-Control")).toBe("no-store");
    const revoked = await Promise.all(
      [cookie, second].map((oldCookie) =>
        me(event("/api/auth/me", { headers: { cookie: oldCookie } })),
      ),
    );
    expect(revoked).toMatchObject([{ status: 401 }, { status: 401 }]);
    expect((await login()).status).toBe(401);
    const freshCookie = await sessionCookie(false, nextPassword);
    expect((await page("/admin", freshCookie)).status).toBe(200);
    expect((await change(freshCookie, nextPassword, password)).status).toBe(403);
  });

  it("rejects unapproved addresses even when configured and verified", async () => {
    const email2 = approvedAdminEmails[1]!;
    db.prepare("UPDATE auth_user SET email=?").run(email2);
    const both = { ...env, ADMIN_EMAILS: approvedAdminEmails.join(",") };
    expect((await login(password, both, email2)).status).toBe(200);
    const other = "unapproved@example.com";
    db.prepare("UPDATE auth_user SET email=?").run(other);
    expect((await login(password, { ...env, ADMIN_EMAILS: other }, other)).status).toBe(401);
  });

  it("rejects unauthorized and expired sessions before password changes", async () => {
    const cookie = await sessionCookie(true);
    const next = crypto.randomUUID();
    expect((await change("", password, next)).status).toBe(401);
    expect(
      (await change(cookie, password, next, { ...env, ADMIN_EMAILS: approvedAdminEmails[1]! }))
        .status,
    ).toBe(403);
    db.exec("UPDATE auth_session SET expires_at=1");
    expect((await change(cookie, password, next)).status).toBe(401);
  });

  it("limits failed password changes across sessions", async () => {
    const cookie = await sessionCookie(true);
    const second = await sessionCookie(true);
    const next = crypto.randomUUID();
    const failed = await Promise.all(
      Array.from({ length: 5 }, () => change(cookie, "wrong", next)),
    );
    expect(failed.map((r) => r.status)).toEqual([400, 400, 400, 400, 400]);
    expect((await change(second, password, next)).status).toBe(429);
  });

  it("accepts only one concurrent replacement of the same password", async () => {
    const first = await sessionCookie(true);
    const second = await sessionCookie(true);
    const results = await Promise.all([
      change(first, password, crypto.randomUUID()),
      change(second, password, crypto.randomUUID()),
    ]);
    expect(results.map((r) => r.status).toSorted()).toEqual([200, 401]);
    expect(db.prepare("SELECT count(*) AS n FROM auth_session").get()?.n).toBe(0);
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
      expect(await changePassword(mutation)).toMatchObject({ status: 403 });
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
    db.exec("UPDATE auth_account SET must_change_password=0");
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
    db.exec("UPDATE auth_account SET must_change_password=0");
    const cookie = await sessionCookie();
    const removed = { ...env, ADMIN_EMAILS: "other@example.com" };
    expect(await me(event("/api/auth/me", { headers: { cookie } }, removed))).toMatchObject({
      status: 403,
    });
    expect((await login(password, removed)).status).toBe(401);
    expect(db.prepare("SELECT count(*) AS n FROM auth_session").get()?.n).toBe(1);
  });

  it("rejects expired sessions and unverified users", async () => {
    db.exec("UPDATE auth_account SET must_change_password=0");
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
