import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath, pathToFileURL } from "node:url";
import * as Effect from "effect/Effect";
import type * as FileSystem from "effect/FileSystem";
import * as Layer from "effect/Layer";
import type * as Path from "effect/Path";
import { afterEach, assert, beforeEach, describe, expect, it } from "vitest";
import { migrations, migrationsUrl } from "./migrations.mock.ts";

// Use the exact Alchemy version that deploys, without adding it to the web app.
const infra = createRequire(new URL("../../../../infra/package.json", import.meta.url));
const alchemy = createRequire(infra.resolve("@alchemy.run/cloudflare"));
type Files = FileSystem.FileSystem | Path.Path;
interface MigrationEngine {
  readonly readMigrationRecords: (directory: string) => Effect.Effect<unknown, unknown, Files>;
  readonly applyAlchemyFormat: (options: {
    readonly executor: object;
    readonly table: string;
    readonly records: unknown;
  }) => Effect.Effect<unknown, unknown>;
}

const isRecord = (value: unknown): value is Readonly<Record<string, unknown>> =>
  typeof value === "object" && value !== null;
const isMigrationEngine = (value: unknown): value is MigrationEngine =>
  isRecord(value) &&
  typeof value.readMigrationRecords === "function" &&
  typeof value.applyAlchemyFormat === "function";
const isNodeServices = (value: unknown): value is { readonly layer: Layer.Layer<Files> } =>
  isRecord(value) && Layer.isLayer(value.layer);

const load = async (path: string): Promise<unknown> => import(pathToFileURL(path).href);
const engine = await load(alchemy.resolve("@alchemy.run/sql/Migrations"));
assert(isMigrationEngine(engine), "Alchemy's migration engine has changed.");
const { applyAlchemyFormat, readMigrationRecords } = engine;
const node = await load(infra.resolve("@effect/platform-node/NodeServices"));
assert(isNodeServices(node), "Effect's Node services have changed.");
const { layer: nodeServices } = node;

const folder = fileURLToPath(migrationsUrl);
const history = "drizzle_migrations";
const historical = migrations.slice(0, 8);
const oldName = (name: string) => `${name.replace(/^\d{14}_/, "")}.sql`;

let directory: string;
beforeEach(() => {
  directory = mkdtempSync(join(tmpdir(), "albatross-migrations-"));
});
afterEach(() => {
  rmSync(directory, { recursive: true, force: true });
});

/** Runs Alchemy's reader and migration engine, and returns the statements it wrote. */
async function deploy(db: DatabaseSync, dir: string): Promise<string[]> {
  const written: string[] = [];
  const executor = {
    dialect: "sqlite",
    query: (sql: string, params: readonly string[] = []) =>
      Effect.sync(() => db.prepare(sql).all(...params)),
    batch: (statements: readonly string[]) =>
      Effect.sync(() => {
        written.push(...statements);
        db.exec("BEGIN");
        try {
          for (const statement of statements) db.exec(statement);
          db.exec("COMMIT");
        } catch (error) {
          db.exec("ROLLBACK");
          throw error;
        }
      }),
  };
  const records = await Effect.runPromise(
    readMigrationRecords(dir).pipe(Effect.provide(nodeServices)),
  );
  await Effect.runPromise(applyAlchemyFormat({ executor, table: history, records }));
  return written;
}

const applied = (db: DatabaseSync) =>
  db.prepare(`SELECT id, name, hash, applied_at FROM ${history} ORDER BY id`).all();
const definitions = (db: DatabaseSync) =>
  db.prepare("SELECT type, name, tbl_name, sql FROM sqlite_master ORDER BY type, name").all();

/** Later migrations may write rows, so test the move with the eight historical ones only. */
function writeFolders(entries: typeof migrations): string {
  const target = join(directory, "folders");
  for (const { name, sql } of entries) {
    mkdirSync(join(target, name), { recursive: true });
    writeFileSync(join(target, name, "migration.sql"), sql);
  }
  return target;
}

/** A database released before the files moved into folders, with one row in every table. */
async function populatedDatabase(): Promise<DatabaseSync> {
  const db = new DatabaseSync(":memory:");
  const flat = join(directory, "flat");
  mkdirSync(flat);
  for (const { name, sql } of historical) writeFileSync(join(flat, oldName(name)), sql);
  await deploy(db, flat);

  db.exec(`
    INSERT INTO auth_user VALUES ('u', 'Admin', 'admin@example.com', 1, NULL, 0, 0);
    INSERT INTO auth_account (id, account_id, provider_id, user_id, created_at, updated_at)
      VALUES ('a', 'google-user', 'google', 'u', 0, 0);
    INSERT INTO auth_session VALUES ('s', 'token', 1, NULL, NULL, 'u', 0, 0);
    INSERT INTO auth_verification VALUES ('v', 'identifier', 'value', 1, 0, 0);
    INSERT INTO auth_rate_limit VALUES ('r', 'key', 1, 0);
  `);
  for (const table of ["journeys", "inquiries", "site_media"]) {
    const values = db
      .prepare(`PRAGMA table_info(${table})`)
      .all()
      .map(({ type }) => (type === "INTEGER" ? "1" : "'preserved'"));
    db.exec(`INSERT INTO ${table} VALUES (${values.join(",")})`);
  }
  return db;
}

function contents(db: DatabaseSync) {
  return Object.fromEntries(
    db
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name <> ?")
      .all(history)
      .map(({ name }) => [String(name), db.prepare(`SELECT * FROM ${String(name)}`).all()]),
  );
}

describe("Alchemy migrations after the move into folders", () => {
  it("only renames the recorded migrations of a populated database", async () => {
    const db = await populatedDatabase();
    try {
      const recorded = applied(db);
      const rows = contents(db);
      const schema = definitions(db);
      expect(recorded.map(({ name }) => name)).toEqual(historical.map(({ name }) => oldName(name)));
      expect(Object.values(rows).map((table) => table.length)).toEqual([1, 1, 1, 1, 1, 1, 1, 1]);

      const written = await deploy(db, writeFolders(historical));

      expect(written).toHaveLength(8);
      expect(written.filter((sql) => !sql.startsWith("UPDATE "))).toEqual([]);
      expect(applied(db)).toEqual(
        recorded.map((row, index) => Object.assign(row, { name: historical[index]?.name })),
      );
      expect(contents(db)).toEqual(rows);
      expect(definitions(db)).toEqual(schema);
    } finally {
      db.close();
    }
  });

  it("gives an empty database the same schema as an upgraded one", async () => {
    const fresh = new DatabaseSync(":memory:");
    const upgraded = await populatedDatabase();
    try {
      await deploy(fresh, folder);
      await deploy(upgraded, folder);

      expect(applied(fresh).map(({ name }) => name)).toEqual(migrations.map(({ name }) => name));
      expect(applied(fresh).map(({ hash }) => hash)).toEqual(
        applied(upgraded).map(({ hash }) => hash),
      );
      expect(definitions(fresh)).toEqual(definitions(upgraded));
      expect(await deploy(upgraded, folder)).toEqual([]);
    } finally {
      fresh.close();
      upgraded.close();
    }
  });
});
