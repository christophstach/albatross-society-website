# Design

## Context

See proposal.md for motivation. The shared contracts and the private API Worker removed most of the assertions that the audit at `5efb918` counted. The server now lives in `apps/api`, the website keeps forwarding, sitemap and previews in `apps/web/src/server`, and schemas are in `packages/contracts`.

At `1d02cfb` the strict rules report 307 findings in handwritten code: 76 in application code, 231 in tests, their helpers and fixtures, and none in `packages/` or `infra`. The previous `.oxlintrc.json` turned off `no-unsafe-type-assertion` and relaxed eight rules for tests. Thirteen suppressions had no reason.

## Goals / Non-Goals

**Goals:**

- Make `pnpm lint` enforce the full default-stack rules everywhere.

**Non-Goals:**

- Restyling code, changing behavior or enabling unrelated rules.

## Decisions

### Copy the shared rules unchanged

Copy `stack-plugin.js` and `type-safety.json` from the default-stack skill to `lint/`, and extend that file from `.oxlintrc.json`. The formatter and the linter skip the folder, so the copy stays identical. Remove the conflicting root setting and test overrides, because root rules win over extended ones. Referencing the skill's path would fail in CI.

### Fix files first, enforce last

Run the strict configuration separately while cleaning up, then switch the main configuration last. Enabling the rules first would need temporary suppressions.

### Prefer proof over suppression

| Pattern                      | Replacement                                                  |
| ---------------------------- | ------------------------------------------------------------ |
| JSON and storage results     | Shared schemas                                               |
| Worker bindings in `env.ts`  | One guard per binding that checks the methods the code calls |
| DOM events and elements      | `instanceof` or `currentTarget`                              |
| Array access in map geometry | Explicit checks or tuples                                    |
| Partial test doubles         | Complete fakes or `satisfies`                                |
| Missing elements in tests    | One helper that fails with a clear message                   |

`as const` remains allowed. A suppression names one rule and explains why the code cannot meet it. `@ts-expect-error` with a reason counts as one, because it reports itself once it is no longer needed.

### Treat bindings as unknown input

The runtime hands the Worker an untyped object, and tests hand it small stand-ins. With `InferEnv` types, every stand-in would need all of Cloudflare's methods or a cast. `InferEnv` also refers to global Cloudflare types that this project does not load beside the DOM library, so its D1, R2, Images, mail and rate limit types are silently `any` here. The guards accept the same values as before.

Cloudflare's package and the DOM library declare the runtime's one `ReadableStream` and one `Response` differently. `MediaBucket` and `ImageService` in `apps/api/src/server/env.ts` therefore describe the few methods the API uses with the DOM types. A type test compares them with Cloudflare's package and leaves only those two types open. This removes every stream cast without a suppression.

### Keep behavior where a rule asks for more

- The map JSON field in the admin area checks only the outline of a pasted map. A full schema check would reject maps that the editor accepts today, so the return has a `@ts-expect-error` with that reason. Checking everything is a separate, visible change.
- Three server log calls keep `console.error`. Effect logging would change their format, which `standardize-effect-observability` does once for both Workers.

### Leave generated code alone

`routeTree.gen.ts` stays in `ignorePatterns`. Its generated casts are outside our control.

## Risks / Trade-offs

- [A replaced assertion can change runtime behavior] → Work in small groups and run the affected tests. Raise any visible change separately.
- [Shared test helpers can hide weak types] → Lint them with the same rules.

## Migration Plan

No deployment step. Revert individual commits if needed.
