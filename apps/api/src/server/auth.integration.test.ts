import { SignInResponseSchema } from "@albatross/contracts/schemas";
import { afterEach, assert, vi, beforeEach, describe, expect, it } from "vitest";
import { handleApi } from "./api/router.ts";
import { approvedAdminEmails } from "./approved-admins.ts";
import { googleCallback, requireAdmin, signIn, signOut } from "./auth.ts";
import { readJson } from "./response.mock.ts";
import { createSqliteD1 } from "./sqlite-d1.mock.ts";

const origin = "https://example.com";
const [email = "", otherEmail = ""] = approvedAdminEmails;

const secret = crypto.randomUUID();
let db: ReturnType<typeof createSqliteD1>["db"];

const env = {
  DB: {},
  BETTER_AUTH_URL: origin,
  BETTER_AUTH_SECRET: secret,
  ADMIN_EMAILS: approvedAdminEmails.join(","),
  GOOGLE_CLIENT_ID: "test-client",
  GOOGLE_CLIENT_SECRET: crypto.randomUUID(),
};

function event(path: string, init: RequestInit = {}, bindings: Record<string, unknown> = env) {
  const request = new Request(origin + path, init);
  return { request, params: {}, env: bindings, waitUntil: undefined };
}

function me(headers: HeadersInit = {}, bindings: Record<string, unknown> = env) {
  return handleApi(new Request(origin + "/api/auth/me", { headers }), bindings);
}

beforeEach(() => {
  ({ db, DB: env.DB } = createSqliteD1());
});
afterEach(() => {
  vi.unstubAllGlobals();
  db.close();
});

async function start(bindings = env, query = "") {
  return signIn(
    event(
      "/api/auth/sign-in/google" + query,
      {
        method: "POST",
        headers: { origin, "CF-Connecting-IP": "192.0.2.1" },
      },
      bindings,
    ),
  );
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
  const url = new URL((await readJson(started, SignInResponseSchema)).url);
  expect(url.origin).toBe("https://accounts.google.com");
  expect(url.searchParams.get("redirect_uri")).toBe(origin + "/api/auth/callback/google");
  const state = url.searchParams.get("state");
  assert.exists(state, "The sign-in address has no state.");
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
  return googleCallback(
    event(
      "/api/auth/callback/google?" + params.toString(),
      { headers: { cookie, "CF-Connecting-IP": "192.0.2.1" } },
      bindings,
    ),
  );
}

async function sessionCookie(address = email) {
  const response = await login(address);
  expect(response.headers.get("Location")).toBe("/admin");
  const cookie = response.headers.getSetCookie().find((c) => c.includes("session_token="));
  assert.exists(cookie, "The answer sets no session cookie.");
  expect(cookie).toMatch(/HttpOnly/i);
  expect(cookie).toMatch(/Secure/i);
  const [pair = ""] = cookie.split(";");
  return pair;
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
    [email, true, otherEmail],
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
    for (let i = 0; i < 5; i++) {
      // oxlint-disable-next-line no-await-in-loop -- Each start must be counted before the next.
      expect((await start()).status).toBe(200);
    }
    expect((await start()).status).toBe(429);
  });

  it("denies missing bindings, unconfigured localhost and unexpected origins", async () => {
    const missingDb = await requireAdmin(event("/api/auth/me", {}, {}));
    expect(missingDb).toMatchObject({ ok: false, response: { status: 503 } });
    const local = { request: new Request("http://localhost/admin"), env: { DB: env.DB } };
    expect(await requireAdmin(local)).toMatchObject({ ok: false, response: { status: 503 } });
  });

  it.each([new Headers(), new Headers({ origin: "https://other.example.com" })])(
    "rejects unsafe mutations with missing or foreign origin",
    async (headers) => {
      const mutation = event("/api/admin/journeys", { method: "POST", headers });
      expect(await requireAdmin(mutation)).toMatchObject({ ok: false, response: { status: 403 } });
      expect(await signIn(mutation)).toMatchObject({ status: 403 });
      expect(await signOut(mutation)).toMatchObject({ status: 403 });
    },
  );

  it("returns to the requested inquiry through Google sign-in", async () => {
    const query = "?inquiry=inq-1";
    expect((await login(email, true, env, false, query)).headers.get("Location")).toBe(
      "/admin/inquiries" + query,
    );
  });

  it("ignores external redirect targets", async () => {
    expect(
      (await login(email, true, env, false, "?inquiry=//example.org")).headers.get("Location"),
    ).toBe("/admin");
  });

  it("answers 401 without a session", async () => {
    expect(await me()).toMatchObject({ status: 401 });
  });

  it("persists a session, authorizes the API, then revokes it on logout", async () => {
    const cookie = await sessionCookie();
    const response = await me({ cookie });
    const id: unknown = expect.any(String);
    expect(await response.json()).toEqual({
      user: { id, email, name: "Editor", avatarUrl: null },
    });
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    const result = await signOut(
      event("/api/auth/logout", { method: "POST", headers: { origin, cookie } }),
    );
    expect(await result.json()).toEqual({ ok: true, logoutUrl: "/admin/login" });
    expect(result.headers.get("Set-Cookie")).toMatch(/Max-Age=0/i);
    expect(await me({ cookie })).toMatchObject({ status: 401 });
  });

  it("answers 503 when an admin list contains an unreadable row", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const cookie = await sessionCookie();
    db.exec("INSERT INTO site_media VALUES ('home.hero', '/images/x.webp', NULL, 'broken', 0)");

    const response = await handleApi(
      new Request(origin + "/api/admin/site-media", { headers: { cookie } }),
      env,
    );

    expect(response.status).toBe(503);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(await response.json()).toEqual({ error: "Stored data could not be read." });
    expect(log).toHaveBeenCalledOnce();
    log.mockRestore();
  });

  it("denies a removed admin at sign-in and on every existing session", async () => {
    const cookie = await sessionCookie();
    const removed = { ...env, ADMIN_EMAILS: "other@example.com" };
    expect(await me({ cookie }, removed)).toMatchObject({
      status: 403,
    });
    expect((await login(email, true, removed)).headers.get("Location")).toContain("unauthorized");
    expect(db.prepare("SELECT count(*) AS n FROM auth_session").get()?.n).toBe(1);
  });

  it("rejects expired sessions and unverified users", async () => {
    const cookie = await sessionCookie();
    db.exec("UPDATE auth_session SET expires_at=1");
    expect(await me({ cookie })).toMatchObject({ status: 401 });
    db.exec("UPDATE auth_user SET email_verified=0");
    expect((await login(email, false)).headers.get("Location")).toContain("unauthorized");
  });
});
