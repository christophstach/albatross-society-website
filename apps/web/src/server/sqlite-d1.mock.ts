import { DatabaseSync, type SQLInputValue } from "node:sqlite";
import { createDb } from "../db/client.ts";
import { migrations } from "../db/migrations.mock.ts";
import { extractD1Binding } from "./env.ts";

/** Runs the actual Drizzle queries against the migrated SQLite schema, through D1's statement API. */
export function createSqliteD1() {
  const db = new DatabaseSync(":memory:");
  for (const { sql } of migrations) db.exec(sql);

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
  return { db, DB };
}

/** The same database through the application's Drizzle client. */
export function createTestDb() {
  const { db: sqlite, DB } = createSqliteD1();
  const binding = extractD1Binding({ DB });
  if (!binding) throw new Error("The test database is not a D1 binding.");
  return { sqlite, DB, db: createDb(binding) };
}
