---
last_mapped_commit: 3e184255e66a3c0244c05a3b32eff8fcef37b080
last_mapped_at: 2026-12-25
---

# Technology Stack

**Analysis Date:** 2026-12-25

## Languages

**Primary:**

- TypeScript `^7.1.2` - Full-stack application (`apps/web/src/**`), shared UI primitives (`packages/ui/src/**`), and Cloudflare infrastructure (`infra/alchemy.run.ts`). Patched with `@effect/tsgo` `^0.79.0` via the root `prepare` script (`package.json`). Configured in `tsconfig.base.json` with `target: "ES2024"`, `module: "ESNext"`, `moduleResolution: "bundler"`, `jsxImportSource: "@solidjs/web"`, `strict: true`, `noUncheckedIndexedAccess: true`, `exactOptionalPropertyTypes: true`, and `verbatimModuleSyntax: true`.

**Secondary:**

- CSS (Pure CSS with Cascade Layers) - Design tokens and styles authored inside `@layer reset, tokens, base, components, utilities` across `packages/ui/src/styles/**` and `apps/web/src/styles/**`.
- SQL (SQLite / Cloudflare D1) - Schema migrations generated and stored in `apps/web/drizzle/*.sql`.

## Runtime

**Environment:**

- Development & Build: Node.js `>=22.22.0` (`package.json` `engines.node`; CI runs Node `24` in `.github/workflows/ci.yml` and `.github/workflows/deploy.yml`; `paseo.json` selects Node `24`; `@types/node` `^24.19.5`).
- Production & Local Edge Runtime: Cloudflare Workers (`workerd` locally via `pnpm dev` / Alchemy dev on port `8787`), configured with `compatibility.date: "2026-11-24"` and `compatibility.flags: ["nodejs_compat"]` in `infra/alchemy.run.ts`.

**Package Manager:**

- `pnpm@12.30.1` (`package.json` `packageManager`) managing an ESM monorepo (`pnpm-workspace.yaml` workspaces: `apps/*`, `packages/*`, `infra`).
- Lockfile: Present (`pnpm-lock.yaml`).
- Workspace Build Controls: `pnpm-workspace.yaml` explicitly allows native builds for `esbuild` and `workerd` (`allowBuilds`) and overrides `"@esbuild-kit/core-utils@3.3.2>esbuild": "0.28.2"` to mitigate GHSA-67mh-4wv8-2f99.

## Frameworks

**Core:**

- SolidJS `^2.0.5` (`solid-js`, `@solidjs/web`) - Reactive UI rendering, hydration, streaming SSR, and `<head>` management via `useHead` from `@solidjs/web` (`apps/web/src/lib/SeoHead.tsx`, `apps/web/src/Document.tsx`).
- `@solidjs/vite-plugin` `^3.0.1` - Solid Start mode directly on Vite 8 (`ssr: true`, `middleware: "./src/middleware.ts"`, `serverRenderSetup: "./src/server-render-setup.tsx"`, `clientSetup: "./src/client-setup.ts"` in `apps/web/vite.config.ts`) without a Nitro adapter.
- TanStack Router (`@tanstack/solid-router` `^2.0.0-rc.12`, `@tanstack/router-plugin` `^1.170.1`) - File-based client and SSR routing (`target: "solid"`, `autoCodeSplitting: true`, routes under `apps/web/src/routes/`, generated tree at `apps/web/src/routeTree.gen.ts`).
- Effect `~4.2.1` (`effect` in `apps/web/package.json` and `infra/package.json`; `@effect/platform-node` `~4.2.1` in `infra/package.json`) - Input validation with `effect/Schema`, typed dependency injection via `Context.Service` / `Layer`, domain errors via `Data.TaggedError` (`apps/web/src/server/errors.ts`), typed environment loading via `Config` / `ConfigProvider` (`apps/web/src/server/env.ts`), and infrastructure composition (`infra/alchemy.run.ts`).
- Alchemy `2.0.0-beta.88` (`alchemy`, `@alchemy.run/cloudflare`, `@alchemy.run/frontend-frameworks`) - Effect-based Infrastructure as Code declaring Cloudflare Workers (`Cloudflare.Website.Vite`), D1, R2, Images, and Email bindings (`infra/alchemy.run.ts`).

**Testing:**

- Vitest `^5.1.2` (`apps/web/vitest.config.ts`) - Test runner for two groups: unit tests (project `unit`, Node) and integration tests (projects `integration-node` in Node and `integration-dom` in `jsdom` `^31.3.0`: server, component, hydration and accessibility), aliasing `cloudflare:workers` to `apps/web/src/server/cloudflare-workers.mock.ts`.
- `@solidjs/testing-library` `1.0.0-rc.2` & `@testing-library/jest-dom` `^8.0.0` - SolidJS 2 component and DOM assertions (`apps/web/src/pages/HomePage.integration.test.tsx`, `apps/web/src/App.hydration.integration.test.tsx`).
- `axe-core` `^4.14.1` - Automated WCAG 2.2 AA accessibility verification across routes (`apps/web/src/pages/a11y.integration.test.tsx`).

**Build/Dev:**

- Vite `^8.4.4` - Bundler and dev server using the Vite Environment API with Rolldown SSR builds externalizing `cloudflare:workers` (`apps/web/vite.config.ts`).
- `oxlint` `^1.98.0` & `oxlint-tsgolint` `7.1.2000` - Type-aware linter enforcing `correctness`, `suspicious`, `perf`, `pedantic`, and `jsx-a11y` rules as errors with `--deny-warnings` (`.oxlintrc.json`).
- `oxfmt` `^0.83.0` - Repository code formatter (`.oxfmtrc.json`: 100 print width, 2-space indent, double quotes, semicolons, trailing commas).
- `@google/design.md` `^0.5.0` - Design system linter validating `DESIGN.md` tokens, references, and WCAG contrast (`pnpm lint:design`).
- `drizzle-kit` `^0.31.11` - SQLite/D1 SQL migration generation and Drizzle Studio (`apps/web/drizzle.config.ts`).

## Key Dependencies

**Critical:**

- `drizzle-orm` `^0.45.4` - Type-safe SQLite/D1 query builder and schema definitions (`apps/web/src/db/client.ts`, `apps/web/src/db/schema.ts`, `apps/web/src/db/auth.ts`).
- `better-auth` `^1.7.31` & `@better-auth/drizzle-adapter` `^1.7.31` - Admin authentication (`better-auth/minimal`) backed by Cloudflare D1 via Drizzle (`apps/web/src/server/auth.ts`).
- `@fontsource-variable/inter` `^5.3.2` & `@fontsource-variable/newsreader` `^5.3.1` - Self-hosted variable fonts imported in `apps/web/src/styles/index.css` and preloaded as `.woff2` files in `apps/web/src/Document.tsx`.
- `@albatross/ui` `workspace:*` - Source-only shared UI and CSS token package (`packages/ui/package.json`) exposing `BrandMark`, `Button`, `SectionHeading`, and `@layer` stylesheets.

**Infrastructure:**

- `@cloudflare/workers-types` `^5.20261217.1` - Type definitions for Cloudflare D1, R2, Images, and SendEmail bindings (`apps/web/src/cloudflare-workers.d.ts`, `apps/web/src/env.d.ts`).
- `@effect/tsgo` `^0.79.0` - TypeScript 7 (`tsgo`) and Oxlint Effect plugin patching (`pnpm prepare`).
- Zero-dependency i18n (`apps/web/src/i18n/**`) - Custom localization supporting `en`, `zh-Hans`, and `zh-Hant` using native `Intl` formatters and mirrored TanStack routes (no third-party i18n library).

## Configuration

**Environment:**

- `.env.example` is present at the repository root documenting local variables (never read or commit `.env` files).
- Runtime environment variables and Cloudflare Worker bindings are accessed through `cloudflare:workers` via `apps/web/src/server/env.ts` (`extractRuntimeEnv`, `getSiteConfigEffect`, `getAuthConfigEffect`, `extractD1Binding`, `extractR2Binding`, `extractImagesBinding`, `extractEmailBinding`).
- Deployment stage resolution and domain invariants are enforced in `apps/web/src/server/deployment.ts` and `infra/alchemy.run.ts` (no `wrangler.toml`).
- Key environment variables required for deployments: `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `ADMIN_EMAILS`, `CUSTOM_DOMAIN` / `STAGING_CUSTOM_DOMAIN`, `SITE_URL`, `VITE_SITE_URL`, `VITE_DEPLOY_STAGE`, `ALCHEMY_STAGE`, and `ALCHEMY_STATE`.

**Build:**

- `apps/web/vite.config.ts` - Vite 8, TanStack Router plugin, SolidJS Start plugin, SSR `cloudflare:workers` externalization, and `@` path alias.
- `apps/web/vitest.config.ts` - Vitest 5 configuration with the unit and integration test groups and the `cloudflare:workers` mock alias.
- `apps/web/drizzle.config.ts` - Drizzle SQLite dialect pointing to `apps/web/src/db/schema.ts` and output directory `apps/web/drizzle/`.
- `tsconfig.base.json`, `tsconfig.json`, `apps/web/tsconfig.json`, `packages/ui/tsconfig.json`, `infra/tsconfig.json` - Project-referenced TypeScript 7 configs.
- `.oxlintrc.json` & `.oxfmtrc.json` - Linting and formatting configs (no ESLint or Prettier).
- `apps/web/public/_headers` - Static asset HTTP security and `Cache-Control` headers.
- `renovate.json` - Automated dependency update grouping and auto-merge rules.
- `paseo.json` - Worktree setup hook (`nvm use 24 && pnpm install`).

## Platform Requirements

**Development:**

- Node.js `>=22.22.0` (Node 24 LTS used in CI and worktree setup) and `pnpm@12.30.1`.
- Local `workerd` runtime (auto-installed via pnpm `allowBuilds`) bound to `http://localhost:8787` (`strictPort: true`) for `pnpm dev` / `pnpm infra:dev`, using local Alchemy state (`State.localState()` under `infra/.alchemy/`).
- Full quality gate command: `pnpm check` (`format:check`, `lint`, `lint:design`, `typecheck`, `test`, `build`).

**Production:**

- Cloudflare Workers deployed via Alchemy v2 (`Cloudflare.Website.Vite` in `infra/alchemy.run.ts`) with Cloudflare Alchemy state (`Cloudflare.state()`), Cloudflare D1, Cloudflare R2, Cloudflare Images, and Cloudflare Email Routing / SendEmail.
- Custom domains: `albatross-society.com` (production) and `staging.albatross-society.com` (staging; single-level subdomain for Cloudflare Free Universal SSL).

---

_Stack analysis: 2026-12-25_
