// @vitest-environment node
import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { expect, it } from "vitest";
import { approvedAdminEmails } from "../src/server/approved-admins.ts";
import { provision } from "./provision-admins.mjs";

function settings(account = "1") {
  return {
    ADMIN_ACCOUNT: account,
    ADMIN_EMAILS: ` ${approvedAdminEmails[0].toUpperCase()}, ${approvedAdminEmails[1]} `,
    ADMIN_BROWSER_CODE: randomBytes(32).toString("hex"),
    ADMIN_RESET: "false",
    CLOUDFLARE_API_TOKEN: crypto.randomUUID(),
    CLOUDFLARE_ACCOUNT_ID: crypto.randomUUID(),
  };
}

function fixture() {
  const db = new DatabaseSync(":memory:");
  for (const migration of ["0003_better_auth", "0004_first_login"]) {
    db.exec(readFileSync(new URL(`../drizzle/${migration}.sql`, import.meta.url), "utf8"));
  }
  const request = async (url, options) => {
    if (options.method === "GET")
      return Response.json({
        success: true,
        result: [
          { name: "albatross-society-db-staging", uuid: "staging" },
          { name: "albatross-society-db", uuid: "prod" },
        ],
      });
    expect(url.endsWith("/prod/query")).toBe(true);
    const { batch } = JSON.parse(options.body);
    const result = batch.map(({ sql, params }) => ({
      success: true,
      meta: { changes: db.prepare(sql).run(...params).changes },
    }));
    return Response.json({ success: true, result });
  };
  const accounts = () =>
    db
      .prepare(`SELECT auth_user.id, email, password, must_change_password
      FROM auth_user JOIN auth_account ON auth_user.id = user_id
      WHERE email_verified = 1 AND account_id = user_id AND provider_id = 'credential'
      ORDER BY email`)
      .all();
  return { db, request, accounts };
}

it("approves one browser for 15 minutes and permits a fresh code after expiry", async () => {
  const { db, request, accounts } = fixture();
  try {
    const env = settings();
    const start = Date.now();
    await provision(env, request);
    const [account] = accounts();
    expect(accounts()).toHaveLength(1);
    expect(account.email).toBe(approvedAdminEmails[0]);
    expect(account.must_change_password).toBe(1);
    const [prefix, expiry, code] = account.password.split(":");
    expect(prefix).toBe("setup-v1");
    expect(Number(expiry)).toBeGreaterThanOrEqual(start + 900000);
    expect(Number(expiry)).toBeLessThanOrEqual(Date.now() + 900000);
    expect(code).toBe(env.ADMIN_BROWSER_CODE);
    await expect(provision({ ...env, ADMIN_ACCOUNT: "2" }, request)).rejects.toThrow("declined");
    expect(accounts()).toEqual([account]);
    expect(db.prepare("SELECT id FROM auth_user").all()).toHaveLength(1);
    db.prepare("UPDATE auth_account SET password=?").run(`setup-v1:1:${code}`);
    const fresh = settings();
    await provision(fresh, request);
    expect(accounts()[0].password.endsWith(":" + fresh.ADMIN_BROWSER_CODE)).toBe(true);
  } finally {
    db.close();
  }
});

it("requires explicit reset before replacing a password or revoking established sessions", async () => {
  const { db, request, accounts } = fixture();
  try {
    await provision(settings(), request);
    await provision(settings("2"), request);
    db.exec("UPDATE auth_account SET must_change_password = 0, password = 'existing-hash'");
    const before = accounts();
    expect(before.map((account) => account.email)).toEqual(approvedAdminEmails);
    for (const account of before) {
      db.prepare(
        "INSERT INTO auth_session (id, token, user_id, created_at, updated_at, expires_at) VALUES (?, ?, ?, 0, 0, 1)",
      ).run(crypto.randomUUID(), crypto.randomUUID(), account.id);
    }
    const replacement = settings("2");
    await expect(provision(replacement, request)).rejects.toThrow("declined");
    expect(accounts()).toEqual(before);
    expect(db.prepare("SELECT user_id FROM auth_session").all()).toHaveLength(2);
    await provision({ ...replacement, ADMIN_RESET: "true" }, request);
    const after = accounts();
    expect(after[0]).toEqual(before[0]);
    expect(after[1].id).toBe(before[1].id);
    expect(after[1].must_change_password).toBe(1);
    expect(after[1].password.endsWith(":" + replacement.ADMIN_BROWSER_CODE)).toBe(true);
    expect(db.prepare("SELECT user_id FROM auth_session").all()).toEqual([
      { user_id: before[0].id },
    ]);
  } finally {
    db.close();
  }
});

it("rejects unsafe configuration before any network request", async () => {
  const env = settings();
  let requests = 0;
  const changes = [
    { ADMIN_ACCOUNT: "both" },
    { ADMIN_ACCOUNT: "unknown" },
    { ADMIN_EMAILS: "one@example.com,ONE@example.com" },
    { ADMIN_EMAILS: `${approvedAdminEmails[0]},another@example.com` },
    { ADMIN_EMAILS: approvedAdminEmails.toReversed().join(",") },
    { ADMIN_EMAILS: approvedAdminEmails.join(",") + ",another@example.com" },
    { ADMIN_RESET: "yes" },
    { ADMIN_BROWSER_CODE: "" },
    { ADMIN_BROWSER_CODE: "a".repeat(63) },
    { ADMIN_BROWSER_CODE: "a".repeat(65) },
    { ADMIN_BROWSER_CODE: "B".repeat(64) },
    { ADMIN_BROWSER_CODE: env.ADMIN_BROWSER_CODE + "\n" },
  ];
  await Promise.all(
    changes.map((change) =>
      expect(
        provision({ ...env, ...change }, () => {
          requests++;
        }),
      ).rejects.toThrow(),
    ),
  );
  expect(requests).toBe(0);
});

it("rejects absent or ambiguous production databases", async () => {
  const prod = { name: "albatross-society-db", uuid: "prod" };
  await Promise.all(
    [[], [prod, prod]].map((result) =>
      expect(
        provision(settings(), async () => Response.json({ success: true, result })),
      ).rejects.toThrow("D1 database unavailable"),
    ),
  );
});
