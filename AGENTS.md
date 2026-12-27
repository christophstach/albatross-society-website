# Project Agent Instructions

This file owns architecture, coding rules, tests and approvals. [README.md](./README.md) owns setup, commands, deployment, environments and recovery.

## Delivery

- Work directly by default. Once verification passes, integrate changes into `main` and push to `origin/main`. Create pull requests only when explicitly requested.
- Never force-push (`--force`) or rewrite history on `main`, and always pause with a clear, non-cryptic, plain-language decision (preferring `ask_question`, matching the user's language, and hiding internal IDs/rule codes) for unapproved breaking changes, public API or schema edits, new dependencies, destructive operations, or merge conflicts.
- A push to `main` also deploys staging, unless deployments are paused.
- Require explicit user confirmation before running `alchemy deploy` or `alchemy destroy`. Never run `alchemy destroy` on `production` or `staging`.
- Stop and get approval before deploying SQL that drops, renames or rebuilds a table or column, and before restoring a D1 restore point.
- Keep `.worktrees/` ignored in `.gitignore`.

## Project Context

- **Domain:** Albatross Society is a travel consulting company offering curated private golf and cultural journeys across Iberia.
- **UI & Styling:** Keep all UI components, layouts, and content grounded in `DESIGN.md`, the CSS token system (`packages/ui/src/styles/**`), and the golf travel consulting domain.

## Tech Stack & Architecture

- **Repository Layout:** `pnpm@12` ESM monorepo (`pnpm-workspace.yaml`: `apps/*`, `packages/*`, `infra`):
  - `apps/web` (`@albatross/web`) — public SolidJS 2 SSR website + admin workspace. It has no database, media, mail or sign-in credentials
  - `apps/api` (`@albatross/api`) — private API Worker with all stored data, mail, quotas, schedule and sign-in secrets, and the D1 migrations in `apps/api/drizzle/`. It has no public address
  - `packages/contracts` (`@albatross/contracts`) — source-only API contracts shared by the browser and both Workers: addresses, limits, `effect/Schema` schemas and the `HttpApi` definition
  - `packages/observability` (`@albatross/observability`) — source-only log records and trace IDs for both Workers, never for browser code
  - `packages/ui` (`@albatross/ui`) — source-only shared design tokens, `@layer` CSS cascade, and UI primitives (`BrandMark`, `Button`, `SectionHeading`)
  - `infra` (`@albatross/infra`) — Alchemy v2 + Effect-TS Cloudflare infrastructure (`infra/alchemy.run.ts`)
- **UI & SSR:** SolidJS 2 (`solid-js`, `@solidjs/web`) with `@solidjs/vite-plugin` in Start mode. `apps/web/vite.config.ts` names the middleware, server render setup and client setup.
- **Routing:** TanStack Solid Router 2 with file-based routes, automatic code splitting and the generated `apps/web/src/routeTree.gen.ts`.
- **Bundler & Hosting:** Vite 8 with Solid Start and Alchemy v2 (`Cloudflare.Website.Vite`), deployed to two Cloudflare Workers.
- **Backend & Data:** Effect v4, Cloudflare D1 with Drizzle ORM, R2, Images, Email Service, and Better Auth (Google sign-in for administrators), all in `apps/api`. The website reaches them only through its `API` service binding.
- **Tooling:** TypeScript 7 with `@effect/tsgo` and the strict options in `tsconfig.base.json`, type-aware `oxlint` with `jsx-a11y`, `oxfmt`, Vitest 5, `@solidjs/testing-library` and `axe-core`.

## Coding & Architecture Rules

### SolidJS 2.0 Conventions

- Always import web helpers (`render`, `hydrate`, `Portal`, `isServer`, `useHead`, etc.) from `@solidjs/web`, never from `solid-js/web`.
- Follow SolidJS 2.0 idioms: 2-arg `createEffect(sourceFn, effectFn)` returning cleanup, `createSignal(() => derived)` for reactive defaults, `omit()` for prop splitting, `class={[...]}` array/object syntax, `<Loading>` / `<Errored>` boundaries, and `useHead` (no `@solidjs/meta`).
- Never perform untracked reactive reads in component bodies; keep reactive reads inside JSX expressions, memos, or tracked computations.
- Keep all shared and route modules SSR-safe: never touch `window`, `document`, `localStorage`, or other browser-only globals at module scope or during synchronous server render.
- Read `apps/web/node_modules/solid-js/skills/` when writing non-trivial Solid 2 code.

### Effect-TS & Alchemy Conventions

- Declare all Cloudflare resources (`Cloudflare.Website.Vite`, D1, R2, Images, Email, secrets/env) in `infra/alchemy.run.ts` using `alchemy`, `@alchemy.run/cloudflare`, and `@alchemy.run/frontend-frameworks`.
- Never add Nitro, `@cloudflare/vite-plugin`, or a manual `wrangler.toml`.
- Take Worker bindings from the `env` argument of the Worker entry and pass them on. Read them through the `extract…Binding` functions in each app's `src/server/env.ts`. Tests pass plain objects as bindings. Do not import `cloudflare:workers`, because `pnpm dev:web` and tests run without it.
- Never give the website a private binding or secret. It uses `apps/web/src/server/api.ts`, and pages must still render when the API does not answer.
- `apps/api` may import only the modules that `apps/web/package.json` exports. `apps/web` must never import `apps/api`.
- Use `effect` v4 `Schema` for all external input validation, typed `Context.Service`/`Layer` services, and `Data.TaggedError` domain errors.
- Use `Cloudflare.state()` for remote stages (`State.localState()` in `alchemy dev`), and single-level staging subdomains (`staging.<domain>`) for Free Universal SSL.
- Generate each D1 migration with `pnpm db:generate --name <name>`, review the SQL and commit its whole folder. Drizzle Kit leaves `NOT NULL` out of text primary keys, so add it to the SQL of a new table before the first deployment. Never edit or delete an applied `migration.sql`. Keep `drizzle-orm` and `drizzle-kit` pinned to the same exact version.
- Keep the ID `BetterAuthSecret` in `infra/alchemy.run.ts`. A new ID creates a new secret and signs out every administrator.
- Never commit secrets or `.env` files to Git, never print secrets in build logs, and never expose them via `VITE_*` environment variables.

### API Contracts

To add or change an API operation:

1. Add its method and path to `packages/contracts/src/operations.ts`.
2. Define its input and response in `packages/contracts/src/schemas/`, and the endpoint with its failures in `packages/contracts/src/api.ts`.
3. Add the handler to its group in `apps/api/src/server/api/handlers/`. A missing handler is a type error. Give every write a policy in `admission.ts`. Validate input with the shared schema.
4. Record its responses in `apps/api/src/server/api/contract.integration.test.ts` with synthetic data, then run `pnpm --filter @albatross/api exec vitest run src/server/api/contract.integration.test.ts -u`. The diff of `packages/contracts/fixtures/responses.json` shows every wire format change.
5. Run `pnpm --filter @albatross/contracts test`. It checks every recorded response against the contract, and fails for an operation without one.
6. Call it through `apps/web/src/lib/api/admin.ts` or `public.ts`. Lint rejects `fetch` anywhere else in browser code.

Public pages must not import `@albatross/contracts/schemas` or `api` at runtime, because the Schema runtime adds about 28 KiB of gzip. Import types only, and check responses with `@albatross/contracts/guards`.

### Type Safety

`lint/` is an exact copy of the default-stack lint rules, and `.oxlintrc.json` extends it. The rules cover all handwritten code, tests included. Do not edit the copy, and do not turn its rules off in `.oxlintrc.json`, because root rules win over extended ones.

- The linter rejects `any`, type assertions except `as const`, non-null assertions, unsafe use of `any` values, `sql<T>`, raw D1 SQL outside test files, and `console`.
- Decode external data with the shared schemas. Public pages use `@albatross/contracts/guards`.
- In tests, use `readJson` (`apps/api/src/server/response.mock.ts`) for API answers, `expectElement` and `sentJson` (`apps/web/src/dom-test-utils.ts`) for elements and sent requests, and `assert` from Vitest for values that must exist.
- An `oxlint-disable-next-line` comment names one rule and gives a reason after `--`. `@ts-expect-error` needs a reason too. `@ts-ignore`, `@ts-nocheck` and file-wide suppressions are not allowed.

### Logs

- Write records only with `writeRecord` or `noteFailure` from `@albatross/observability`. They contain only the fields in `packages/observability/src/fields.ts`. Before adding a field, make sure that it can't hold who a visitor is or anything they typed.
- Never turn on Cloudflare's invocation logs or traces, neither in `infra/alchemy.run.ts` nor in the dashboard. They record visitors' browsers, locations and addresses.

### Token-Based CSS & Fonts

- Author pure CSS inside the declared cascade: `@layer reset, tokens, base, components, utilities`.
- Consume semantic custom properties from `packages/ui/src/styles/tokens.semantic.css` — never hardcode colors, spacing, font scales, or border radii.
- Self-host fonts via Fontsource (`@fontsource-variable/*`) and preload critical `.woff2` files in `apps/web/src/Document.tsx`; never load external font CDNs.
- Preserve `prefers-reduced-motion`, `prefers-color-scheme`, and `forced-colors` support across all styles.

### Security, SEO & Accessibility Standards

- Enforce strict CSP (`default-src 'self'`, `object-src 'none'`, `base-uri 'none'`) and security headers for pages in `apps/web/src/middleware.ts` and for static files in `apps/web/public/_headers`. Pages allow scripts with a per-request nonce via `event.nonce`. Static files allow no scripts.
- Serve `X-Robots-Tag: noindex, nofollow` and `Disallow: /` in `/robots.txt` for every stage except `production` and on every `*.workers.dev` address.
- Every page route must render `<SeoHead>` (`apps/web/src/lib/SeoHead.tsx`, backed by `useHead`) with a unique title, description, canonical URL, `hreflang` alternates, Open Graph / Twitter cards, and Schema.org JSON-LD.
- Maintain a single `<h1>` per page, proper landmarks (`<header>`, `<nav>`, `<main>`, `<footer>`), skip-to-content link, `:focus-visible` indicators, WCAG 2.2 AA contrast, and passing `axe-core` route checks (`apps/web/src/pages/a11y.integration.test.tsx`).

### Internationalization (i18n) Rules

- Supported locales: `en` (default, unprefixed `/`), `zh-Hans` (`/zh-hans`), and `zh-Hant` (`/zh-hant`).
- Keep i18n zero-dependency using `apps/web/src/i18n/**` (`useI18n()`, `localizePath()`, `Intl` formatters) with strict dictionary key parity across all three locales.
- Mirror each new public page route under `apps/web/src/routes/zh-hans/` and `apps/web/src/routes/zh-hant/`, importing the shared component from `apps/web/src/pages/`.

### Testing Rules

- `*.test.ts(x)` is a unit test: pure in-process logic in Node, without database, network, server or DOM. `*.integration.test.ts(x)` is everything else.
- The file extension picks the integration environment: `.ts` runs in Node, `.tsx` in jsdom.
- A test that passes a `Request` through a handler or middleware and checks the `Response` is an integration test, even with fake bindings.
- Node is the only automatic guard for unit tests. Reviews check for database and network use.
- Use one test file per component, page or store, next to the code. Move validation and other pure rules into a unit file.
- Unit files share one module graph, and jsdom files share one window and module graph. Reset new module-level state in `apps/web/src/dom-test-setup.ts` for jsdom files, and in the test file itself for unit files. Put a test that needs `vi.mock` in a Node integration file, where each file has its own modules.
- While developing, run `pnpm test:unit` for logic and a single file for anything rendered: `pnpm --filter @albatross/web exec vitest run <path>`, with the path relative to `apps/web`. For the API, use `@albatross/api`. Watch with `pnpm --filter @albatross/web exec vitest --project unit`.

### Quality Gates

- Before finishing any code or documentation change, run `pnpm check` (`format:check`, `lint`, `lint:design`, `typecheck`, `test`, `build`) and fix every warning and error.
- Use `oxlint` (with `oxlint-tsgolint`) and `oxfmt` exclusively — do not add ESLint or Prettier.
