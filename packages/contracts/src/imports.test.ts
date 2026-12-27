import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import manifest from "../package.json" with { type: "json" };

const root = new URL("./", import.meta.url);
const files = readdirSync(root, { recursive: true, encoding: "utf8" }).filter(
  (file) => file.endsWith(".ts") && !/\.(test|mock)\.ts$/.test(file),
);

/** The contract reaches browsers and every Worker, so it may use its own files and Effect only. */
function foreignImports(source: string): string[] {
  return [...source.matchAll(/(?:from|import)\s*\(?\s*"([^"]+)"/g)]
    .map((match) => match[1] ?? "")
    .filter((name) => !/^(\.\.?\/(?!.*\.\.\/\.\.)|effect(\/|$))/.test(name));
}

describe("contract imports", () => {
  it.each(files)("%s uses only Effect and its own files", (file) => {
    expect(foreignImports(readFileSync(new URL(file, root), "utf8"))).toEqual([]);
  });

  it.each([
    'import { requireAdmin } from "../../../apps/api/src/server/auth.ts";',
    'import { createSignal } from "solid-js";',
    'export { env } from "cloudflare:workers";',
    'const db = await import("drizzle-orm");',
    'import "@albatross/web";',
  ])("rejects %s", (source) => {
    expect(foreignImports(source)).toHaveLength(1);
  });

  it("depends only on Effect", () => {
    expect(Object.keys(manifest.dependencies)).toEqual(["effect"]);
  });

  // Public pages load these, so not even Effect is allowed at runtime.
  it.each(["guards.ts", "limits.ts", "operations.ts"])("%s has no runtime imports", (file) => {
    const source = readFileSync(new URL(file, root), "utf8");
    expect(source.replaceAll(/import type [^;]+;/g, "")).not.toMatch(/^\s*(import|export) .*from/m);
  });
});
