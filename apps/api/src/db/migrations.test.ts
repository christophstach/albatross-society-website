import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { migrations, migrationsUrl } from "./migrations.mock.ts";

it("keeps the applied migrations unchanged and before any newer one", () => {
  const recorded = readFileSync(new URL("history.sha256", migrationsUrl), "utf8")
    .trimEnd()
    .split("\n");
  const current = migrations.map(
    ({ name, sql }) => `${createHash("sha256").update(sql).digest("hex")}  ${name}/migration.sql`,
  );

  expect(recorded).toHaveLength(8);
  expect(current.slice(0, recorded.length)).toEqual(recorded);
});

it("names every migration with a timestamp that Drizzle Kit and Alchemy recognize", () => {
  expect(migrations.filter(({ name }) => !/^\d{14}_.+/.test(name))).toEqual([]);
});
