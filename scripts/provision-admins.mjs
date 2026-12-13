import { approvedAdminEmails } from "../src/server/approved-admins.ts";

const databaseName = "albatross-society-db";

function selectedAdmin(env) {
  const emails = env.ADMIN_EMAILS?.split(",").map((email) => email.trim().toLowerCase());
  if (
    emails?.length !== approvedAdminEmails.length ||
    emails.some((email, index) => email !== approvedAdminEmails[index]) ||
    !["1", "2"].includes(env.ADMIN_ACCOUNT) ||
    !["true", "false"].includes(env.ADMIN_RESET)
  ) {
    throw new Error("Invalid account selection or allowlist");
  }
  if (!/^[0-9a-f]{64}$/.test(env.ADMIN_BROWSER_CODE)) {
    throw new Error("Invalid browser code");
  }
  return emails[Number(env.ADMIN_ACCOUNT) - 1];
}

function statements(email, code, reset) {
  const now = Date.now();
  const marker = `setup-v1:${now + 15 * 60_000}:${code}`;
  return [
    {
      sql: `INSERT INTO auth_user (id, name, email, email_verified, created_at, updated_at)
            SELECT ?, ?, ?, 1, ?, ? WHERE NOT EXISTS (
              SELECT 1 FROM auth_account WHERE password GLOB 'setup-v1:*:' || ?
            ) ON CONFLICT(email) DO NOTHING`,
      params: [crypto.randomUUID(), email.split("@")[0], email, now, now, code],
    },
    {
      // Check reset permission at write time, including if setup just completed.
      sql: `INSERT INTO auth_account (id, user_id, account_id, provider_id, password, must_change_password, created_at, updated_at)
            SELECT ?, id, id, 'credential', ?, 1, ?, ? FROM auth_user
            WHERE email = ? AND email_verified = 1
              AND NOT EXISTS (SELECT 1 FROM auth_account
                              WHERE user_id <> auth_user.id AND password GLOB 'setup-v1:*:' || ?)
            ON CONFLICT(provider_id, account_id) DO UPDATE SET
              password = excluded.password, must_change_password = 1, updated_at = excluded.updated_at
            WHERE user_id = excluded.user_id AND (must_change_password = 1 OR ? = 'true')`,
      params: [crypto.randomUUID(), marker, now, now, email, code, reset],
    },
    {
      sql: `DELETE FROM auth_session WHERE user_id IN (
              SELECT auth_user.id FROM auth_user JOIN auth_account ON auth_account.user_id = auth_user.id
              WHERE email = ? AND provider_id = 'credential' AND password = ? AND must_change_password = 1
            )`,
      params: [email, marker],
    },
  ];
}

export async function provision(env, request = fetch) {
  const email = selectedAdmin(env);
  if (!env.CLOUDFLARE_API_TOKEN || !env.CLOUDFLARE_ACCOUNT_ID) {
    throw new Error("Missing Cloudflare credentials");
  }
  const base = `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(env.CLOUDFLARE_ACCOUNT_ID)}/d1/database`;
  async function d1(path, body) {
    const response = await request(base + path, {
      method: body ? "POST" : "GET",
      redirect: "error",
      headers: {
        Authorization: `Bearer ${env.CLOUDFLARE_API_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: body && JSON.stringify(body),
    });
    if (!response.ok) throw new Error("D1 request failed");
    const { success, result } = await response.json();
    if (!success || !Array.isArray(result)) throw new Error("Unexpected D1 response");
    return result;
  }

  const databases = await d1(`?name=${databaseName}`);
  const matches = databases.filter((db) => db.name === databaseName);
  if (matches.length !== 1 || !matches[0].uuid) throw new Error("D1 database unavailable");

  // A single D1 batch keeps approval and session revocation together.
  const batch = statements(email, env.ADMIN_BROWSER_CODE, env.ADMIN_RESET);
  const results = await d1(`/${encodeURIComponent(matches[0].uuid)}/query`, { batch });
  if (results.length !== batch.length || results.some((result) => !result.success)) {
    throw new Error("D1 batch failed");
  }
  if (results[1].meta?.changes !== 1) {
    throw new Error("Browser approval declined");
  }
}

if (import.meta.main) {
  try {
    await provision(process.env);
    console.log("Browser approved for 15 minutes. Previous sessions for this account revoked.");
  } catch {
    // Never print API errors, SQL parameters, passwords or hashes.
    console.error(
      "Approval failed. Check the account, browser code, reset option and production D1 configuration.",
    );
    process.exitCode = 1;
  }
}
