import { hashPassword } from "better-auth/crypto";
import { approvedAdminEmails } from "../src/server/approved-admins.ts";

const databaseName = "albatross-society-db";

function selectedAdmins(env) {
  const emails = env.ADMIN_EMAILS?.split(",").map((email) => email.trim().toLowerCase());
  if (
    emails?.length !== approvedAdminEmails.length ||
    emails.some((email, index) => email !== approvedAdminEmails[index]) ||
    !["1", "2", "both"].includes(env.ADMIN_ACCOUNT)
  ) {
    throw new Error("Invalid account selection or allowlist");
  }
  const admins = emails.flatMap((email, index) => {
    const number = String(index + 1);
    if (env.ADMIN_ACCOUNT !== "both" && env.ADMIN_ACCOUNT !== number) return [];
    const password = env[`ADMIN_PASSWORD_${number}`];
    if (
      !password ||
      password.trim().length < 20 ||
      password.length > 128 ||
      /[\r\n]/.test(password)
    ) {
      throw new Error("Use a single-line admin password of 20 to 128 characters");
    }
    return [{ email, password }];
  });
  if (env.ADMIN_PASSWORD_1?.normalize("NFKC") === env.ADMIN_PASSWORD_2?.normalize("NFKC")) {
    throw new Error("Use different passwords");
  }
  return admins;
}

async function statements({ email, password }) {
  const hash = await hashPassword(password);
  const now = Date.now().toString();
  return [
    {
      sql: `INSERT INTO auth_user (id, name, email, email_verified, created_at, updated_at)
            VALUES (?, ?, ?, 1, ?, ?)
            ON CONFLICT(email) DO UPDATE SET email_verified = 1, updated_at = excluded.updated_at`,
      params: [crypto.randomUUID(), email.split("@")[0], email, now, now],
    },
    {
      sql: `INSERT INTO auth_account (id, user_id, account_id, provider_id, password, must_change_password, created_at, updated_at)
            SELECT ?, id, id, 'credential', ?, 1, ?, ? FROM auth_user WHERE email = ?
            ON CONFLICT(provider_id, account_id) DO UPDATE SET
              password = excluded.password, must_change_password = 1, updated_at = excluded.updated_at`,
      params: [crypto.randomUUID(), hash, now, now, email],
    },
    {
      sql: "DELETE FROM auth_session WHERE user_id = (SELECT id FROM auth_user WHERE email = ?)",
      params: [email],
    },
  ];
}

export async function provision(env, request = fetch) {
  const admins = selectedAdmins(env);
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

  // A single D1 batch keeps each password change and its session revocations together.
  const batch = (await Promise.all(admins.map(statements))).flat();
  const results = await d1(`/${encodeURIComponent(matches[0].uuid)}/query`, { batch });
  if (results.length !== batch.length || results.some((result) => !result.success)) {
    throw new Error("D1 batch failed");
  }
}

if (import.meta.main) {
  try {
    await provision(process.env);
    console.log("Selected admin accounts provisioned and previous sessions revoked.");
  } catch {
    // Never print API errors, SQL parameters, passwords or hashes.
    console.error(
      "Provisioning failed. Check the admin settings, D1 migration and Cloudflare permissions.",
    );
    process.exitCode = 1;
  }
}
