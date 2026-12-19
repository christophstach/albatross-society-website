// @vitest-environment node
import { readFileSync, readdirSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { getTableColumns } from "drizzle-orm";
import { expect, it } from "vitest";
import { account } from "./auth.ts";

const migration = (name: string) => readFileSync(`drizzle/${name}`, "utf8");
const upgrade = "0005_google_only_auth.sql";

it.each(["empty", "populated"])("migrates a %s database to Google sign-in", (state) => {
  const db = new DatabaseSync(":memory:");
  try {
    for (const file of readdirSync("drizzle").toSorted()) {
      if (file.endsWith(".sql") && file < upgrade) db.exec(migration(file));
    }
    const content = ["journeys", "inquiries", "site_media"];
    if (state === "populated") {
      db.exec(`
        INSERT INTO auth_user VALUES ('u', 'Admin', 'admin@example.com', 1, NULL, 0, 0);
        INSERT INTO auth_account (id, account_id, provider_id, user_id, password, created_at, updated_at)
          VALUES ('a', 'u', 'credential', 'u', 'old-hash', 0, 0);
        INSERT INTO auth_session VALUES ('s', 'token', 1, NULL, NULL, 'u', 0, 0);
        INSERT INTO auth_verification VALUES ('v', 'identifier', 'value', 1, 0, 0);
        INSERT INTO auth_rate_limit VALUES ('r', 'key', 1, 0);
      `);
      for (const table of content) {
        const values = db
          .prepare(`PRAGMA table_info(${table})`)
          .all()
          .map(({ type }) => (type === "INTEGER" ? "1" : "'preserved'"));
        db.exec(`INSERT INTO ${table} VALUES (${values.join(",")})`);
      }
    }
    const rows = (table: string) => db.prepare(`SELECT * FROM ${table}`).all();
    const before = content.map(rows);
    db.exec(migration(upgrade));
    for (const table of [
      "auth_user",
      "auth_account",
      "auth_session",
      "auth_verification",
      "auth_rate_limit",
    ]) {
      expect(rows(table)).toEqual([]);
    }
    expect(content.map(rows)).toEqual(before);
    expect(db.prepare("PRAGMA foreign_key_check").all()).toEqual([]);
    expect(
      db
        .prepare("PRAGMA table_info(auth_account)")
        .all()
        .map(({ name }) => name),
    ).toEqual(Object.values(getTableColumns(account)).map(({ name }) => name));
  } finally {
    db.close();
  }
});
