import { getColumns, getTableName, sql, type SQL } from "drizzle-orm";
import type { SQLiteColumn, SQLiteTable } from "drizzle-orm/sqlite-core";
import * as Effect from "effect/Effect";
import * as Result from "effect/Result";
import * as Schema from "effect/Schema";
import { StorageUnavailableError } from "./errors.ts";

/** Drizzle returns timestamps as dates, but an unreadable value becomes an invalid date. */
export const StoredDateSchema = Schema.Date.check(
  Schema.makeFilter((value) => !Number.isNaN(value.getTime()), { message: "Invalid date." }),
);

/** Reads JSON columns as text, so a malformed value fails its own row and not the whole query. */
export function recordColumns(table: SQLiteTable): Record<string, SQLiteColumn | SQL> {
  return Object.fromEntries(
    Object.entries(getColumns(table)).map(([key, column]) => [
      key,
      column.dataType === "object json" ? sql`${column}` : column,
    ]),
  );
}

/** Decodes rows selected with `recordColumns`. A failure logs the table and key, never contents. */
export function recordDecoder<S extends Schema.ConstraintDecoder<unknown>>(
  table: SQLiteTable,
  key: string,
  schema: S,
): (row: Record<string, unknown>) => Result.Result<S["Type"], StorageUnavailableError> {
  const decode = Schema.decodeUnknownResult(schema);
  return (row) =>
    Result.mapError(decode(row), () => {
      // oxlint-disable-next-line no-console -- Workers Logs reads this format until every Worker logs through Effect.
      console.error("Stored row could not be read.", { table: getTableName(table), id: row[key] });
      return new StorageUnavailableError({ message: "Stored data could not be read." });
    });
}

/** Keeps storage errors typed. Any other rejection stays a defect. */
export function repositoryEffect<A>(
  run: () => Promise<A>,
): Effect.Effect<A, StorageUnavailableError> {
  return Effect.tryPromise({ try: run, catch: (error) => error }).pipe(
    Effect.catch((error) =>
      error instanceof StorageUnavailableError ? Effect.fail(error) : Effect.die(error),
    ),
  );
}
