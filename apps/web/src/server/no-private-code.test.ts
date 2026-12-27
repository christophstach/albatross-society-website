import { expect, it } from "vitest";
import packageJson from "../../package.json" with { type: "json" };

const sources = import.meta.glob<string>(
  ["../**/*.{ts,tsx}", "!../**/*.{test,mock}.{ts,tsx}", "!../routeTree.gen.ts"],
  { query: "?raw", import: "default", eager: true },
);

/** Packages, modules and settings that only the private API may use. */
const PRIVATE_IMPORT =
  /from "(?:@albatross\/api|better-auth|@better-auth|drizzle-orm|cloudflare:workers|@albatross\/contracts\/api|[./]+\/api\/src)/;
const PRIVATE_SETTING =
  /BETTER_AUTH|GOOGLE_CLIENT|ADMIN_EMAILS|INQUIRY_EMAIL|RATE_LIMIT|D1Database|R2Bucket/;

it("contains no database, sign-in or mail code", () => {
  expect(Object.keys(sources).length).toBeGreaterThan(50);
  const offenders = Object.entries(sources)
    .filter(([, code]) => PRIVATE_IMPORT.test(code) || PRIVATE_SETTING.test(code))
    .map(([file]) => file);
  expect(offenders).toEqual([]);
});

it("cannot install a private package", () => {
  // pnpm only resolves declared packages, so an undeclared import fails the build.
  const packages = Object.keys({ ...packageJson.dependencies, ...packageJson.devDependencies });
  expect(packages.filter((name) => /api|auth|drizzle/.test(name))).toEqual([]);
});

it("keeps logging out of browser code", () => {
  const importers = Object.entries(sources)
    .filter(([, code]) => code.includes('"@albatross/observability"'))
    .map(([file]) => file);
  expect(importers.toSorted()).toEqual(["../worker.ts", "./api.ts", "./observe.ts"]);
  // Only the server middleware and other server modules may import those.
  const viaServer = Object.entries(sources)
    .filter(([file, code]) => !file.startsWith("./") && /from "[^"]*server\//.test(code))
    .map(([file]) => file);
  expect(viaServer.toSorted()).toEqual(["../middleware.ts", "../worker.ts"]);
});
