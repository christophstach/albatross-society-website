import { readdirSync, readFileSync } from "node:fs";

export const migrationsUrl = new URL("../../drizzle/", import.meta.url);

/** Every committed migration in the order Alchemy applies it. */
export const migrations = readdirSync(migrationsUrl, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map(({ name }) => ({
    name,
    sql: readFileSync(new URL(`${name}/migration.sql`, migrationsUrl), "utf8"),
  }))
  .toSorted((a, b) => a.name.localeCompare(b.name));

/** Finds a migration by the number it had before the timestamped folders. */
export function migrationIndex(number: string): number {
  const index = migrations.findIndex(({ name }) => name.includes(`_${number}_`));
  if (index === -1) throw new Error(`Migration ${number} not found.`);
  return index;
}
