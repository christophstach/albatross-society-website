import { execFileSync } from "node:child_process";
import { readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";
import { getColumns, is } from "drizzle-orm";
import { getTableConfig, SQLiteTable } from "drizzle-orm/sqlite-core";
import { expect, it } from "vitest";
import { migrations, migrationsUrl } from "./migrations.mock.ts";
import * as schema from "./schema.ts";

const tables = Object.values(schema)
  .filter((value) => is(value, SQLiteTable))
  .map((table: SQLiteTable) => ({ table, config: getTableConfig(table) }));
const byName = (a: { name: unknown }, b: { name: unknown }) =>
  String(a.name).localeCompare(String(b.name));

it("matches the tables, columns, foreign keys and named indexes of a migrated database", () => {
  const db = new DatabaseSync(":memory:");
  try {
    for (const { sql } of migrations) db.exec(sql);
    const pragma = (name: string, target: string) => db.prepare(`PRAGMA ${name}(${target})`).all();

    expect(
      db
        .prepare("SELECT name FROM sqlite_master WHERE type = 'table'")
        .all()
        .map(({ name }) => ({ name }))
        .toSorted(byName),
    ).toEqual(tables.map(({ config: { name } }) => ({ name })).toSorted(byName));

    for (const { table, config } of tables) {
      expect(
        // Columns added by a later migration come last, so compare them by name.
        pragma("table_info", config.name)
          .map((column) => ({
            name: column.name,
            type: String(column.type).toLowerCase(),
            // Drizzle Kit v1 leaves NOT NULL out of primary keys. The older tables have it.
            notNull: column.notnull === 1 || column.pk === 1,
            primary: column.pk === 1,
            default: column.dflt_value,
          }))
          .toSorted(byName),
      ).toEqual(
        Object.values(getColumns(table))
          .map((column) => ({
            name: column.name,
            type: column.getSQLType(),
            notNull: column.notNull,
            primary: column.primary,
            default:
              column.default === undefined
                ? null
                : typeof column.default === "string"
                  ? `'${column.default}'`
                  : String(column.default),
          }))
          .toSorted(byName),
      );

      expect(
        pragma("index_list", config.name)
          .filter(({ origin }) => origin !== "pk")
          .map((index) => ({
            name: index.name,
            unique: index.unique === 1,
            // "c" is a named CREATE INDEX. "u" would be an inline UNIQUE constraint.
            origin: index.origin,
            columns: pragma("index_info", String(index.name)).map(({ name }) => name),
          }))
          .toSorted(byName),
      ).toEqual(
        config.indexes
          .map(({ config: index }) => ({
            name: index.name,
            unique: index.unique,
            origin: "c",
            columns: index.columns.map((column) => ("name" in column ? column.name : undefined)),
          }))
          .toSorted(byName),
      );

      expect(
        pragma("foreign_key_list", config.name).map((key) => ({
          columns: [key.from],
          foreign: [key.table, key.to],
          onDelete: String(key.on_delete).toLowerCase(),
          onUpdate: String(key.on_update).toLowerCase(),
        })),
      ).toEqual(
        config.foreignKeys.map((key) => {
          const { columns, foreignTable, foreignColumns } = key.reference();
          return {
            columns: columns.map(({ name }) => name),
            foreign: [getTableConfig(foreignTable).name, ...foreignColumns.map(({ name }) => name)],
            onDelete: key.onDelete ?? "no action",
            onUpdate: key.onUpdate ?? "no action",
          };
        }),
      );
      expect(config.uniqueConstraints).toEqual([]);
    }
  } finally {
    db.close();
  }
});

it("leaves Drizzle Kit nothing to generate", () => {
  const before = readdirSync(migrationsUrl);
  const output = execFileSync(
    process.execPath,
    ["node_modules/drizzle-kit/bin.js", "generate", "--explain", "--output", "json"],
    { cwd: fileURLToPath(new URL("../../", import.meta.url)), encoding: "utf8" },
  );

  expect(JSON.parse(output)).toEqual({ status: "no_changes", dialect: "sqlite" });
  expect(readdirSync(migrationsUrl)).toEqual(before);
});
