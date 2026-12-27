import { inSpan, writeRecord, type SpanName } from "@albatross/observability";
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
      const id = row[key];
      writeRecord("Error", "unreadableRow", {
        table: getTableName(table),
        recordId: typeof id === "string" ? id : undefined,
      });
      return new StorageUnavailableError({ message: "Stored data could not be read." });
    });
}

/** Runs a method in a span. Storage errors stay typed. Any other rejection stays a defect. */
export function repositoryEffect<A>(
  name: SpanName,
  run: () => Promise<A>,
): Effect.Effect<A, StorageUnavailableError> {
  return inSpan(
    name,
    Effect.tryPromise({ try: run, catch: (error) => error }).pipe(
      Effect.catch((error) =>
        error instanceof StorageUnavailableError ? Effect.fail(error) : Effect.die(error),
      ),
    ),
  );
}
