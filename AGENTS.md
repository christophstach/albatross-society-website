# Project Agent Instructions

## Orchestration & Delivery

- **Work directly by default.** Answer questions, investigate issues, and implement cohesive low-risk changes (including bug fixes, UI, CSS, copy, docs and tests) without loading the orchestrator, spawning workers or creating orchestration artifacts. Multiple steps, files, checks or a commit alone do not trigger orchestration.
- **Escalate only when warranted.** Use `orchestrator` (`.agents/skills/orchestrator/SKILL.md`) when explicitly requested, for routine GitHub Actions edits (`LIGHT`), substantial features or refactors benefiting from parallel work or independent review (`STANDARD`), and high-risk work such as authentication, security, database migrations or production infrastructure (`STRICT`). Highest risk wins. Reassess if scope changes.
- In orchestrated runs, follow the skill's Hybrid Delegation and isolation rules. All modes retain the approval, verification and delivery rules below.
- **Delivery Mode (`delivery_mode: direct_main`):** In this repository, direct delivery to `main` is preferred—do not create extra pull requests unless explicitly requested. During orchestrated work, still isolate active edits in temporary worktrees so `main` stays clean while work is in progress. Once all verification gates pass, fast-forward/merge directly into `main`, push to `origin/main`, and clean up temporary worktrees and `orch/<run_id>/*` branches.
- Never force-push (`--force`) or rewrite history on `main`, and always pause with a clear, non-cryptic, plain-language decision (preferring `ask_question`, matching the user's language, and hiding internal IDs/rule codes) for unapproved breaking changes, public API or schema edits, new dependencies, destructive operations, or merge conflicts.
- Keep `.worktrees/` ignored in `.gitignore`.

## Project Context

- **Domain:** Albatross Society is a travel consulting company offering curated golf tours.
- **Current Stage:** This repository is a clean, production-ready boilerplate—there is no final visual design, brand copy, or tour catalog content yet.
- **Future Work:** Keep all upcoming UI components, layouts, and content additions grounded in the CSS token system (`src/styles/**`) and the golf travel consulting domain.

## Tech Stack & Architecture

- **Framework & Routing:** SolidJS 2 (`solid-js@2`, `@solidjs/web`), `@solidjs/vite-plugin` in Start mode (`ssr: true`, `serverFunctions: true`, middleware at `./src/middleware.ts`), `@solidjs/router@2`, `@solidjs/meta@2`, and `filesystem-routing` (typed routes + HTTP method handlers).
- **Server & Edge Output:** Nitro v3 (`nitro/vite`) with `serverEntry: false` and the `cloudflare-module` preset (`compatibilityDate: "2026-12-01"`), emitting `.output/server/index.mjs` and `.output/public`.
- **Infrastructure & Effect Runtime:** Effect-TS (`effect@4`, `@effect/platform-node`) paired with Alchemy (`alchemy`, `@alchemy.run/cloudflare`) defined in `alchemy.run.ts`.
- **Styling:** Layered vanilla CSS custom properties in `src/styles/**` (no Tailwind or CSS-in-JS runtime).
- **Internationalization (i18n):** Zero-dependency localization in `src/i18n/**` supporting English (`en`), Simplified Chinese (`zh-Hans`), and Traditional Chinese (`zh-Hant`) with file-based localized routes, SSR `<html lang>` resolution, and `Intl` formatters.
- **Testing & Tooling:** Vitest + `@solidjs/testing-library` + `@testing-library/jest-dom` (`jsdom`), TypeScript (`tsc --noEmit`), `oxlint` (including strict `jsx-a11y` rules), `oxfmt`, Vite 8 (`@` alias -> `./src`), `pnpm` 12 (`pnpm@12.21.0`), and Node `>=22.22.0`.

## Repository Map

- `alchemy.run.ts` — Effect-TS + Alchemy Cloudflare infrastructure definition
- `vite.config.ts` — Vite 8, `filesystem-routing`, `@solidjs/vite-plugin` (Start/SSR), and Nitro v3 (`cloudflare-module`) config
- `vitest.config.ts` — Vitest test runner and SolidJS testing configuration
- `file-routes.d.ts` — Generated `virtual:file-routes` type declarations (tracked in Git so fresh clones pass `pnpm typecheck` immediately)
- `.oxlintrc.json`, `.oxfmtrc.json`, `tsconfig.json`, `pnpm-workspace.yaml`, `.env.example` — Linting, formatting, TypeScript, workspace, and environment templates
- `src/Document.tsx` — Root HTML document shell (sets `<html lang="...">` dynamically per SSR request from `getRequestEvent()`, head metadata, hydration script, body mount)
- `src/App.tsx` — Root SolidJS application shell (router, default `<SeoHead />`, skip-to-content link, `<main>` landmark, and `<Loading>` boundary; `@solidjs/meta@2` uses Solid's built-in head registry without a provider)
- `src/router.ts` — Router setup connected to generated filesystem routes
- `src/middleware.ts` — Server request middleware (security headers, request lifecycle)
- `src/env.d.ts` — Ambient TypeScript declarations
- `src/i18n/config.ts` — Locale registry (`en`, `zh-Hans`, `zh-Hant`), URL prefix mapping (`/`, `/zh-hans`, `/zh-hant`), pathname helpers, and `Accept-Language` negotiation
- `src/i18n/dictionaries/{en,zh-Hans,zh-Hant,index}.ts` — Strictly typed translation dictionaries with full key parity
- `src/i18n/translator.ts` — Typed translation interpolation and `Intl` date/number/currency formatters
- `src/i18n/context.tsx` — SSR-safe SolidJS 2 `<I18nProvider>` and `useI18n()` hook (syncs `document.documentElement.lang` in browser)
- `src/i18n/index.ts`, `src/i18n/i18n.test.tsx` — Public i18n entrypoint and unit tests
- `src/lib/seo.ts` — SEO metadata, canonical URL, and Schema.org JSON-LD helpers
- `src/lib/SeoHead.tsx` — Reusable `<SeoHead>` component built on `@solidjs/meta`
- `src/lib/seo.test.ts` — Unit tests for SEO utilities
- `src/server/env.ts` — Typed server environment access and validation
- `src/server/env.test.ts` — Unit and type tests for server environment configuration
- `src/styles/index.css` — Main stylesheet entry importing all CSS layers in order
- `src/styles/layers.css` — Explicit `@layer` cascade declaration
- `src/styles/reset.css` — Baseline CSS reset and `prefers-reduced-motion` defaults
- `src/styles/tokens.primitives.css` — Raw primitive design tokens (including CJK font stacks and line-height tokens)
- `src/styles/tokens.semantic.css` — Semantic design tokens (light/dark, `forced-colors`, and `prefers-reduced-motion` mappings)
- `src/styles/base.css` — Base element, typography (including `:lang(zh-Hans)` and `:lang(zh-Hant)` rules), and global `:focus-visible` styles
- `src/styles/a11y.css` — Accessibility utilities (`.sr-only`, `.sr-only-focusable`, `.skip-link`); global `:focus-visible`, `prefers-reduced-motion`, and `forced-colors` rules live in `base.css`, `reset.css`, and `tokens.semantic.css`
- `src/routes/index.tsx` — Home page route
- `src/routes/zh-hans/index.tsx` and `src/routes/zh-hant/index.tsx` — File-based localized home routes re-exporting `src/routes/index.tsx`
- `src/routes/index.test.tsx` — Home route component tests
- `src/routes/[...404].tsx` — Catch-all 404 route
- `src/routes/sitemap.xml.ts` — Dynamic XML sitemap endpoint emitting localized URLs with `xhtml:link` `hreflang` alternates
- `public/robots.txt` — Crawler instructions including the `Sitemap:` directive

## Commands

| Script            | Underlying Command                                           | Purpose                                                                 |
| ----------------- | ------------------------------------------------------------ | ----------------------------------------------------------------------- |
| `pnpm dev`        | `vite dev`                                                   | Start local Vite + SolidJS SSR dev server                               |
| `pnpm build`      | `vite build`                                                 | Build production client and Nitro Cloudflare Worker bundle (`.output/`) |
| `pnpm preview`    | `vite preview`                                               | Preview the production build locally                                    |
| `pnpm infra:plan` | `alchemy plan`                                               | Preview Alchemy infrastructure changes                                  |
| `pnpm infra:dev`  | `alchemy dev`                                                | Run Alchemy infrastructure in dev mode                                  |
| `pnpm deploy`     | `alchemy deploy`                                             | Deploy application and Cloudflare resources via Alchemy                 |
| `pnpm destroy`    | `alchemy destroy`                                            | Tear down Alchemy-managed resources                                     |
| `pnpm check`      | `pnpm fmt:check && pnpm lint && pnpm typecheck && pnpm test` | Run all formatting, linting, typechecking, and test gates               |
| `pnpm fmt`        | `oxfmt`                                                      | Format repository files                                                 |
| `pnpm fmt:check`  | `oxfmt --check`                                              | Verify formatting without modifying files                               |
| `pnpm lint`       | `oxlint`                                                     | Lint source files (including `jsx-a11y`)                                |
| `pnpm lint:fix`   | `oxlint --fix`                                               | Auto-fix safe lint issues                                               |
| `pnpm typecheck`  | `tsc --noEmit`                                               | Run strict TypeScript typechecking                                      |
| `pnpm test`       | `vitest run`                                                 | Execute unit and component tests                                        |

## Coding & Architecture Rules

### SolidJS 2 Conventions

- Always import web helpers (`render`, `hydrate`, `Portal`, `isServer`, etc.) from `@solidjs/web`, never from `solid-js/web`.
- Use SolidJS 2's `<Loading>` boundary for asynchronous rendering states.
- Never perform untracked reactive reads in component bodies; keep reactive reads inside JSX expressions, memos, or tracked computations.
- Keep all shared and route modules SSR-safe: never touch `window`, `document`, `localStorage`, or other browser-only globals at module scope or during synchronous server render.
- Never install `@solidjs/start`; Start-mode SSR, middleware, and server functions are provided directly by `@solidjs/vite-plugin`.

### Effect-TS & Alchemy Conventions

- Declare all Cloudflare resources (Workers, domains, KV/R2/D1, bindings) in `alchemy.run.ts` using `alchemy` and `@alchemy.run/cloudflare`.
- Never add `@cloudflare/vite-plugin` or a manual `wrangler.toml`.
- Use `effect` v4 (`effect`, `@effect/platform-node`) for typed server logic and infrastructure programs, validating server configuration through `src/server/env.ts`.
- Never commit secrets or `.env` files to Git, and never expose private secrets via `VITE_*` environment variables.

### Token-Based CSS Rules

- Author vanilla CSS inside the declared cascade: `@layer reset, tokens, base, components, utilities`.
- Consume semantic custom properties from `src/styles/tokens.semantic.css` in components and layouts—never hardcode colors, spacing, font scales, or border radii.
- Preserve responsive accessibility preferences across all styles: `prefers-reduced-motion`, `prefers-color-scheme`, and `forced-colors`.

### SEO & Accessibility Standards

- Every page route must render `<SeoHead>` (`src/lib/SeoHead.tsx`) with a unique title, description, and canonical URL.
- Use a single `<h1>` per page, proper HTML landmarks (`<header>`, `<nav>`, `<main>`, `<footer>`), and preserve the skip-to-content link.
- Guarantee full keyboard navigability and a high-contrast `:focus-visible` indicator on every interactive element.
- Maintain WCAG 2.2 AA contrast ratios across light, dark, and forced-colors themes.
- Keep Schema.org JSON-LD helpers in `src/lib/seo.ts` ready for `TravelAgency` and `TouristTrip` (curated golf tour) structured data.
- All `oxlint` `jsx-a11y` rules in `.oxlintrc.json` must pass with zero warnings and zero errors.

### Internationalization (i18n) Rules

- Supported locales: `en` (default, unprefixed `/`), `zh-Hans` (Simplified Chinese, `/zh-hans`), and `zh-Hant` (Traditional Chinese, `/zh-hant`).
- Keep i18n zero-dependency using `src/i18n/**` (`useI18n()`, `localizePath()`, `Intl` formatters)—never hardcode user-facing copy in components or routes, and keep all three dictionaries (`en`, `zh-Hans`, `zh-Hant`) in strict key parity.
- File-based routing & SSR Start mode: for each new page route under `src/routes/`, mirror its localized entry under `src/routes/zh-hans/` and `src/routes/zh-hant/` (re-exporting the shared page component) so `filesystem-routing` generates typed routes and Start-mode SSR renders the correct `<html lang>` on initial HTML.
- SEO `hreflang` & CJK a11y: `<SeoHead>` emits localized canonical URLs, `hreflang` alternates (`en`, `zh-Hans`, `zh-Hant`, `x-default`), and `og:locale` / `og:locale:alternate`; preserve `:lang(zh-Hans)` and `:lang(zh-Hant)` font/line-height hooks (`--font-sans-zh-hans`, `--font-sans-zh-hant`, `--font-serif-zh-hans`, `--font-serif-zh-hant`, `--leading-cjk`) so Simplified and Traditional glyph variants render accurately.

### Quality Gates

- Run `pnpm check` and `pnpm build` before concluding changes.
- Use `oxlint` and `oxfmt` exclusively—do not add ESLint or Prettier.
