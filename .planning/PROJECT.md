# Albatross Society — Default Stack Alignment

## What This Is

Albatross Society is a trilingual (`en`, `zh-Hans`, `zh-Hant`) private golf and cultural travel consulting website and admin CMS built on SolidJS 2 SSR, TanStack Solid Router v2, Vite 8, Effect v4, Drizzle ORM, Better Auth, and Cloudflare Workers via Alchemy v2.

This milestone aligns the existing production codebase (mapped in `.planning/codebase/`) to the full `/default-stack` architectural, type-safety, security, observability, and testing standard.

## Core Value

**End-to-end type safety, strict architectural isolation, and production-grade reliability from Cloudflare D1 to the browser** — with zero `as` type-assertion gaps, a private API Worker solely owning bindings and secrets, protected public write endpoints, idempotent background work, structured observability, and a fast, high-signal test pyramid.

## Existing System Context

Brownfield codebase mapped on 2026-12-25 in `.planning/codebase/`:

- [STACK.md](./codebase/STACK.md) — SolidJS 2, TanStack Router v2, Vite 8, Effect v4, Alchemy v2, Drizzle ORM 0.45, Better Auth, Vitest 5, `axe-core`, TypeScript 7 + `@effect/tsgo`, `oxlint` + `oxfmt`.
- [ARCHITECTURE.md](./codebase/ARCHITECTURE.md) — Currently a single Cloudflare Worker (`apps/web`) handling SSR, static assets, custom regex API router, Better Auth, D1/R2/Images/Email bindings, and admin CMS.
- [STRUCTURE.md](./codebase/STRUCTURE.md) — `apps/web`, `packages/ui`, `infra`.
- [CONCERNS.md](./codebase/CONCERNS.md) — Cataloged tech debt, known bugs (`waitUntil` dropped by custom router, `coverImage` dropped on duplicate, draft "View" 404, 429 login error misclassification, scroll-reveal lazy chunk race, admin CSS bundled on public routes), security gaps, and scaling limits.
- [TESTING.md](./codebase/TESTING.md) — Vitest 5 suite with `jsdom`, `node:sqlite`, and `axe-core`; `pnpm test:unit` and `pnpm test:integration`, with `pnpm test` running both.
- [CONVENTIONS.md](./codebase/CONVENTIONS.md) & [INTEGRATIONS.md](./codebase/INTEGRATIONS.md).

## Milestone Goals (Target State)

1. **Private API Worker & Shared Contracts (`apps/api` + `packages/contracts`)**
   - Extract all backend logic, database (`DB`), media (`MEDIA`), image transforms (`IMAGES`), email (`INQUIRY_EMAIL`), and OAuth/provider secrets into a private Cloudflare Worker (`apps/api`) powered by Effect v4 `HttpApi`, typed services/layers, and tagged errors.
   - Define browser-safe `effect/Schema` request/response/error contracts in `packages/contracts` covering every browser-called route (public journeys, site media, inquiries, media delivery, Google auth/session, and all admin CMS routes).
   - Forward same-origin `/api/*` (and SSR data/auth lookups) from `apps/web` to `apps/api` over a private Cloudflare service binding declared in `infra/alchemy.run.ts`.
   - Keep `apps/web` focused on routes, SSR document/hydration, i18n, and app-specific composition; keep reusable UI/tokens in `packages/ui`.
   - Enforce browser-contract completeness with an automated test/audit.

2. **Database & Drizzle v1 Alignment**
   - Upgrade Drizzle (`drizzle-orm` + `drizzle-kit`) to v1 (`rc` until GA), adopt `drizzle-orm/d1` and `drizzle-orm/effect-schema`, and use `db.batch()` for atomic D1 writes.
   - Replace per-read `ensureSeededJourneys` checks with migration-based seeding (`INSERT OR IGNORE`) and add missing D1 indexes where needed while keeping migrations strictly backward-compatible with running code.
   - Convert the eight flat migrations to the Drizzle v1 folder layout byte-for-byte in one commit before generating anything new; a mixed layout fails the Alchemy deploy (see `research/PITFALLS.md`).

3. **End-to-End Types & Strict Lint Enforcement (`lint/`)**
   - Copy `default-stack`'s `lint/` folder (`lint/type-safety.json`, `lint/stack-plugin.js`) into the repository root and extend `./lint/type-safety.json` in `.oxlintrc.json` at full strength (`consistent-type-assertions: never`, `no-non-null-assertion`, `no-explicit-any`, `no-unsafe-*` including `no-unsafe-type-assertion`, `no-console`, `stack/no-raw-d1`, `stack/no-typed-sql`).
   - Eliminate all 138 strict-lint findings in 24 non-test files (measured 2026-12-25), plus those in tests, across `apps/*`, `packages/*`, and `infra/`, decoding all external/unknown boundaries (`fetch` responses, JSON columns, env, requests) via `effect/Schema`.
   - Ensure every `oxlint-disable` names a single rule and includes an explicit rationale.

4. **Public Write Endpoint Protection**
   - Add Cloudflare Workers rate-limit bindings in `infra/alchemy.run.ts` and enforce rate limits + request body size limits on every public write endpoint (`POST /api/inquiries`, auth sign-in).
   - Enforce `Origin` validation in `apps/api` for browser write requests.
   - Add a honeypot field and minimum fill-time check for the public inquiry form, validated in `apps/api` and returning typed failures from `packages/contracts` with clear localized user messages.

5. **Reliable, Idempotent Background Work**
   - Fix `waitUntil` propagation cleanly in the new `apps/api` Effect Worker runtime.
   - Make inquiry notification emails idempotent using a unique job key persisted in D1 (checked before side effects), with explicit timeouts and bounded retries using Effect `Schedule`, logging final failures as structured errors.

6. **Observability (Logs, Spans, & Optional OTLP Tracing)**
   - Set Cloudflare Workers `observability` explicitly on every Worker (`apps/web` and `apps/api`) in `infra/alchemy.run.ts`.
   - Wire Effect structured JSON logging (`Logger.layer([Logger.consoleJson])`), `Effect.annotateLogs` request context, and `Effect.fn("Service.method")` spans across services — keeping secrets and PII out of logs.
   - Support cross-Worker OTLP tracing (`effect/observability` + `OtlpExporter.Flusher` flushed in `ctx.waitUntil` with trace-header forwarding over the service binding) where configured cleanly without breaking Free Tier / unconfigured local dev.

7. **Admin Data Layer (`@tanstack/query-core`)**
   - Wrap `@tanstack/query-core` in a lightweight, in-memory-only Solid helper for `/admin` queries/mutations (replacing ad-hoc `fetch` + `AbortController` + `refreshToken` plumbing across admin pages).

8. **Fast, Meaningful Test Pyramid** — ✓ Phase 1, except the browser-contract completeness tests, which come with the API split
   - Split and document a fast pure-Node unit test command (`pnpm test:unit`) separate from jsdom/DB/integration/a11y suites (`pnpm test:integration`, `pnpm test`), measuring and recording comparable before/after timings.
   - Break up monolithic `HomePage.test.tsx` (1,286 lines) into focused suites, add browser-contract completeness tests, and preserve SSR/client hydration parity (`App.hydration.test.tsx`) and `axe-core` WCAG checks.

9. **Related High-Impact Reliability & Bug Fixes**
   - Resolve high-impact bugs directly adjacent to the refactored surfaces: preserving `coverImage` when duplicating a journey, gating/handling draft "View" links cleanly, distinguishing `429` rate-limited responses on admin login, preventing scroll-reveal stuck-hidden elements on lazy routes, and code-splitting `admin.css` out of public pages.

## Out of Scope

- Changing the visual brand identity, editorial copy, or `DESIGN.md` token system.
- Adding external font CDNs, third-party analytics, or replacing zero-dependency i18n (`en`, `zh-Hans`, `zh-Hant`).
- Changing the admin authentication provider (stays Google-only OAuth via Better Auth + allowlist).
- Running `alchemy deploy` or `alchemy destroy` automatically (always requires explicit user confirmation).
- Moving beyond Cloudflare Free Tier compatible resources.

## Constraints & Standards

- **Tech Stack:** SolidJS 2 (`@solidjs/web`), TanStack Solid Router v2, Vite 8, Effect v4, Drizzle ORM, Better Auth, Alchemy v2, Cloudflare Workers/D1/R2/Images/Email, TypeScript 7 + `@effect/tsgo`, `oxlint` + `oxfmt`, Vitest 5 + `axe-core`.
- **Quality Gate:** `pnpm check` (`format:check`, `lint`, `lint:design`, `typecheck`, `test`, `build`) must pass cleanly with zero warnings before integration.
- **Database Safety:** Applied migrations in `apps/web/drizzle/` (or migrated `apps/api/drizzle/`) remain immutable; all changes are additive, backward-compatible new migrations; record a D1 Time Travel restore point before any destructive production migration.
- **Delivery:** Work directly on `main` only after verification passes (or feature worktrees merged cleanly), never force-push, and pause for explicit confirmation before `alchemy deploy` / `alchemy destroy`.
- **Finished Features Only:** No feature flags; everything integrated to `main` is complete and active.

## Key Decisions

| Decision                                                                  | Rationale                                                                                                                                         | Outcome |
| ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| Full `apps/api` + `packages/contracts` split                              | Matches `/default-stack` single-shape backend rule: private API Worker alone holds DB/secrets, site forwards `/api/*` via private service binding | Adopted |
| Target Drizzle v1 (`rc`) + `drizzle-orm/effect-schema`                    | Matches `/default-stack` DB standard; research confirmed the Better Auth adapter accepts v1 RC and tested a safe migration-layout conversion      | Adopted |
| Adopt strict `lint/type-safety.json` + `stack-plugin.js` at full strength | Enforces end-to-end type safety mechanically via `oxlint --type-aware --deny-warnings`                                                            | Adopted |
| Run pre-roadmap technical research                                        | De-risks Drizzle v1 + Better Auth, Effect v4 `HttpApi` on Workers, Alchemy v2 service/rate-limit/observability APIs, and OTLP flusher patterns    | Adopted |
| Include TanStack Query for admin, OTLP tracing and the adjacent bug fixes | Chosen by the user at the requirements gate on 2026-12-25                                                                                         | Adopted |
| Standard GSD workflow profile                                             | Interactive phase checkpoints, 5–8 phases, plan checking & verification enabled                                                                   | Adopted |
| Name integration tests `*.integration.test.ts(x)`                         | Decided for Phase 1: every other test file is a unit test in Node, and later phases add tests by this rule                                        | Adopted |

---

_Last updated: 2026-12-26 after Phase 1_

_Initialized: 2026-12-25 via `/gsd-new-project`_
