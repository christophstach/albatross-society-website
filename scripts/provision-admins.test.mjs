// @vitest-environment node
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { verifyPassword } from "better-auth/crypto";
import { expect, it } from "vitest";
import { approvedAdminEmails } from "../src/server/approved-admins.ts";
import { provision } from "./provision-admins.mjs";

function settings() {
  return {
    ADMIN_ACCOUNT: "both",
    ADMIN_EMAILS: ` ${approvedAdminEmails[0].toUpperCase()}, ${approvedAdminEmails[1]} `,
    ADMIN_PASSWORD_1: crypto.randomUUID(),
    ADMIN_PASSWORD_2: crypto.randomUUID(),
    CLOUDFLARE_API_TOKEN: crypto.randomUUID(),
    CLOUDFLARE_ACCOUNT_ID: crypto.randomUUID(),
  };
}

it("creates compatible credentials and revokes sessions only for the selected reset", async () => {
  const db = new DatabaseSync(":memory:");
  try {
    db.exec(readFileSync(new URL("../drizzle/0003_better_auth.sql", import.meta.url), "utf8"));
    db.exec(readFileSync(new URL("../drizzle/0004_first_login.sql", import.meta.url), "utf8"));
    const request = async (url, options) => {
      if (options.method === "GET")
        return Response.json({
          success: true,
          result: [
            { name: "albatross-society-db-preview", uuid: "preview" },
            { name: "albatross-society-db", uuid: "prod" },
          ],
        });
      expect(url.endsWith("/prod/query")).toBe(true);
      const { batch } = JSON.parse(options.body);
      for (const { sql, params } of batch) db.prepare(sql).run(...params);
      return Response.json({ success: true, result: batch.map(() => ({ success: true })) });
    };
    const env = settings();
    await provision(env, request);
    const getAccounts = () =>
      db
        .prepare(`SELECT auth_user.id, email, password, must_change_password
      FROM auth_user JOIN auth_account ON auth_user.id = user_id
      WHERE email_verified = 1 AND account_id = user_id AND provider_id = 'credential'
      ORDER BY email`)
        .all();
    const before = getAccounts();
    expect(before.map((account) => account.email)).toEqual(approvedAdminEmails);
    expect(before.map((account) => account.must_change_password)).toEqual([1, 1]);
    await Promise.all(
      before.map(async (account, index) => {
        expect(
          await verifyPassword({
            hash: account.password,
            password: env[`ADMIN_PASSWORD_${index + 1}`],
          }),
        ).toBe(true);
        db.prepare(
          "INSERT INTO auth_session (id, token, user_id, created_at, updated_at, expires_at) VALUES (?, ?, ?, 0, 0, 1)",
        ).run(crypto.randomUUID(), crypto.randomUUID(), account.id);
      }),
    );
    // Simulate both users finishing their first sign-in before one requests a reset.
    db.exec("UPDATE auth_account SET must_change_password = 0");
    const replacement = crypto.randomUUID().repeat(4).slice(0, 128);
    await provision(
      { ...env, ADMIN_ACCOUNT: "2", ADMIN_PASSWORD_1: undefined, ADMIN_PASSWORD_2: replacement },
      request,
    );
    const after = getAccounts();
    expect(after.map((account) => account.must_change_password)).toEqual([0, 1]);
    expect(before[0].password === after[0].password).toBe(true);
    expect(await verifyPassword({ hash: after[1].password, password: replacement })).toBe(true);
    expect(before[1].id).toBe(after[1].id);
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
    { ADMIN_ACCOUNT: "unknown" },
    { ADMIN_EMAILS: "one@example.com,ONE@example.com" },
    { ADMIN_EMAILS: `${approvedAdminEmails[0]},another@example.com` },
    { ADMIN_EMAILS: approvedAdminEmails.toReversed().join(",") },
    { ADMIN_EMAILS: approvedAdminEmails.join(",") + ",another@example.com" },
    { ADMIN_PASSWORD_1: "" },
    { ADMIN_PASSWORD_2: env.ADMIN_PASSWORD_1 },
    { ADMIN_PASSWORD_1: "short" },
    { ADMIN_PASSWORD_1: "x".repeat(129) },
    { ADMIN_PASSWORD_1: env.ADMIN_PASSWORD_1 + "\n" },
    { ADMIN_PASSWORD_2: env.ADMIN_PASSWORD_2 + "\r" },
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
