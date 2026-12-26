# Design

## Context

See proposal.md for motivation. The audit at `5efb918` counted 63 type assertions and 20 non-null assertions in application code, and 131 and 24 in tests. `.oxlintrc.json` turns off `no-unsafe-type-assertion` and relaxes six unsafe-operation rules for tests. One suppression has no reason.

Shared contracts and the API Worker rewrite many of these files, so this change follows them and starts with a new count.

## Goals / Non-Goals

**Goals:**

- Make `pnpm lint` enforce the full default-stack rules everywhere.

**Non-Goals:**

- Restyling code, changing behavior or enabling unrelated rules.

## Decisions

### Copy the shared rules unchanged

Copy `stack-plugin.js` and `type-safety.json` from the default-stack skill to `lint/`, and extend that file from `.oxlintrc.json`. Remove the conflicting root setting and test overrides, because root rules win over extended ones. Referencing the skill's path would fail in CI.

### Fix files first, enforce last

Run the strict configuration separately while cleaning up, then switch the main configuration in the final commit. `pnpm check` stays green throughout. Enabling the rules first would need temporary suppressions.

### Prefer proof over suppression

| Pattern                      | Replacement                                                                         |
| ---------------------------- | ----------------------------------------------------------------------------------- |
| JSON and storage results     | Shared schemas                                                                      |
| Worker bindings in `env.ts`  | `InferEnv` types from Alchemy, with test bindings supplied through one typed helper |
| DOM events and elements      | `instanceof` or `currentTarget`                                                     |
| Array access in map geometry | Explicit checks or tuples                                                           |
| Partial test doubles         | Complete fakes or `satisfies`                                                       |
| Missing elements in tests    | One helper that fails with a clear message                                          |

`as const` remains allowed. A suppression names one rule and explains why the type system cannot express the case. The expected use is conflicting types between Cloudflare and the DOM library for streams.

### Leave generated code alone

`routeTree.gen.ts` stays in `ignorePatterns`. Its 27 generated casts are outside our control.

## Risks / Trade-offs

- [A replaced assertion can change runtime behavior] → Work in small groups and run the affected tests. Raise any visible change separately.
- [Shared test helpers can hide weak types] → Lint them with the same rules.

## Migration Plan

No deployment step. Revert individual commits if needed.
