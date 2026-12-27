import { DatabaseSync, type SQLInputValue } from "node:sqlite";
import { createDb } from "../db/client.ts";
import { migrations } from "../db/migrations.mock.ts";
import { extractD1Binding } from "./env.ts";

/** Runs the actual Drizzle queries against the migrated SQLite schema, through D1's statement API. */
export function createSqliteD1() {
  const db = new DatabaseSync(":memory:");
  for (const { sql } of migrations) db.exec(sql);

  const DB = {
    /** One transaction, like D1. It runs without a pause, so no other query can join it. */
    async batch(statements: { execute: () => unknown }[]) {
      db.exec("BEGIN");
      try {
        const results = statements.map((statement) => statement.execute());
        db.exec("COMMIT");
        return results;
      } catch (error) {
        db.exec("ROLLBACK");
        throw error;
      }
    },
    prepare(sql: string) {
      // oxlint-disable-next-line stack/no-raw-d1 -- This is node:sqlite. It answers the SQL that Drizzle sends to D1.
      const statement = db.prepare(sql);
      return {
        bind(...values: SQLInputValue[]) {
          const execute = () => ({ success: true, meta: {}, results: statement.all(...values) });
          return {
            execute,
            async raw() {
              return statement.all(...values).map((row) => Object.values(row));
            },
            async all() {
              return execute();
            },
            async run() {
              return { success: true, meta: statement.run(...values) };
            },
          };
        },
      };
    },
  };
  return { db, DB };
}

/** The same database through the application's Drizzle client. */
export function createTestDb() {
  const { db: sqlite, DB } = createSqliteD1();
  const binding = extractD1Binding({ DB });
  if (!binding) throw new Error("The test database is not a D1 binding.");
  return { sqlite, DB, db: createDb(binding) };
}
