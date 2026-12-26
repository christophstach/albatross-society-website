---
last_mapped_commit: 3e184255e66a3c0244c05a3b32eff8fcef37b080
last_mapped_at: 2026-12-25
---

# Codebase Structure

**Analysis Date:** 2026-12-25

## Directory Layout

```text
albatross-society-website/
├── apps/
│   └── web/                         # Primary SolidJS 2 SSR app, admin CMS, and HTTP API (`@albatross/web`)
│       ├── drizzle/                 # Ordered SQL migrations for Cloudflare D1 (`0000_*.sql`..`0007_*.sql`)
│       ├── public/                  # Static files copied verbatim (headers, icons, OG cards, editorial WebP images)
│       ├── src/
│       │   ├── components/          # Public UI components + `admin/` CMS workspace components
│       │   ├── content/             # Static fallback journeys, media slot definitions, shared validation constants
│       │   ├── db/                  # Drizzle ORM schemas (`schema.ts`, `auth.ts`), D1 client, auto-seeder
│       │   ├── i18n/                # Zero-dependency localization config, Solid context, translator, 3 dictionaries
│       │   ├── lib/                 # Client reactive stores, SEO head/JSON-LD builders, theme & router hooks
│       │   ├── pages/               # Page-level view components (`HomePage`, `journeys/`, `admin/`)
│       │   ├── routes/              # TanStack file-based route wrappers (`en`, `zh-hans/`, `zh-hant/`, `admin/`)
│       │   ├── server/              # Edge domain services, Better Auth, env extractors, and `api/` HTTP routes
│       │   └── styles/              # App-specific CSS (`index.css`, `components.css`, `admin.css`)
│       ├── drizzle.config.ts        # Drizzle Kit SQLite migration configuration
│       ├── package.json             # Web workspace dependencies and scripts
│       ├── tsconfig.json            # Web TypeScript config (`@/*` alias)
│       ├── vite.config.ts           # Vite 8 + TanStack Router + Solid Start plugin config
│       └── vitest.config.ts         # Vitest unit and integration projects and `cloudflare:workers` mock alias
├── packages/
│   └── ui/                          # Source-only shared UI primitives and `@layer` CSS token system (`@albatross/ui`)
│       ├── src/
│       │   ├── components/          # Reusable Solid primitives (`BrandMark`, `Button`, `SectionHeading`)
│       │   └── styles/              # Cascade layers, reset, primitive/semantic tokens, base, and a11y CSS
│       ├── package.json             # Exports `.`, `./styles`, `./styles/*` directly from `src/`
│       └── tsconfig.json            # UI package TypeScript config
├── infra/                           # Cloudflare infrastructure as code via Alchemy v2 (`@albatross/infra`)
│   ├── alchemy.run.ts               # Stack definition (D1, R2, Images, Email, `Cloudflare.Website.Vite`)
│   ├── package.json                 # Alchemy CLI scripts (`dev`, `plan`, `deploy`, `destroy`)
│   └── tsconfig.json                # Infra TypeScript config
├── .github/workflows/               # GitHub Actions CI (`ci.yml`) and Cloudflare deployment (`deploy.yml`)
├── .planning/                       # GSD planning and codebase analysis documents
├── AGENTS.md                        # Authoritative agent rules, architecture standards, and quality gates
├── CLAUDE.md                        # Claude-specific operational notes importing `AGENTS.md`
├── DESIGN.md                        # Design system specification validated by `pnpm lint:design`
├── .oxfmtrc.json                    # `oxfmt` formatting configuration
├── .oxlintrc.json                   # Type-aware `oxlint` lint rules (including `jsx-a11y`)
├── package.json                     # Root monorepo scripts (`pnpm check`, `pnpm dev`, `pnpm deploy`)
├── pnpm-workspace.yaml              # Workspace globs (`apps/*`, `packages/*`, `infra`) and esbuild override
├── tsconfig.base.json               # Shared strict TypeScript 7 compiler options
└── tsconfig.json                    # Root TypeScript project references
```

## Directory Purposes

**`apps/web/src/routes/`:**

- Purpose: File-based TanStack Solid Router definitions compiled into `apps/web/src/routeTree.gen.ts`.
- Contains: Thin `createFileRoute` wrappers that delegate immediately to components in `apps/web/src/pages/`, plus the root layout `__root.tsx`.
- Key files: `apps/web/src/routes/__root.tsx`, `apps/web/src/routes/index.tsx`, `apps/web/src/routes/journeys/$slug.tsx`, `apps/web/src/routes/zh-hans/`, `apps/web/src/routes/zh-hant/`, `apps/web/src/routes/admin/`.

**`apps/web/src/pages/`:**

- Purpose: Locale-agnostic page components for public routes, journey catalog/detail views, and admin views.
- Contains: Full page compositions combining `<SeoHead>`, stores, i18n copy, and feature components; co-located page and `axe-core` accessibility tests.
- Key files: `apps/web/src/pages/HomePage.tsx`, `apps/web/src/pages/AboutPage.tsx`, `apps/web/src/pages/ExperiencesPage.tsx`, `apps/web/src/pages/InquirePage.tsx`, `apps/web/src/pages/PrivacyPage.tsx`, `apps/web/src/pages/NotFoundPage.tsx`, `apps/web/src/pages/journeys/JourneysPage.tsx`, `apps/web/src/pages/journeys/JourneyDetailPage.tsx`, `apps/web/src/pages/admin/AdminDashboardPage.tsx`, `apps/web/src/pages/admin/AdminInquiriesPage.tsx`, `apps/web/src/pages/admin/AdminMediaPage.tsx`, `apps/web/src/pages/admin/AdminLoginPage.tsx`, `apps/web/src/pages/admin/journeys/AdminNewJourneyPage.tsx`, `apps/web/src/pages/admin/journeys/AdminEditJourneyPage.tsx`.

**`apps/web/src/components/`:**

- Purpose: Reusable feature components for the public site and the admin CMS workspace (`components/admin/`).
- Contains: Navigation chrome (`SiteHeader.tsx`, `SiteFooter.tsx`), journey presentation (`JourneyCard.tsx`, `JourneyDetail.tsx`, `RouteMap.tsx`, `IberiaRouteMap.tsx`, `IberiaDirectory.tsx`), conversion widgets (`InquiryForm.tsx`, `ConciergeChannels.tsx`, `FaqAccordion.tsx`, `ProcessSteps.tsx`), and admin tools (`AdminShell.tsx`, `JourneyEditor.tsx`, `RouteMapBuilder.tsx`, `MediaManager.tsx`, `ImageUploadField.tsx`, `InquiryList.tsx`, `mapPresets.ts`, `routeGeometry.ts`, `types.ts`).
- Key files: `apps/web/src/components/SiteHeader.tsx`, `apps/web/src/components/InquiryForm.tsx`, `apps/web/src/components/JourneyDetail.tsx`, `apps/web/src/components/admin/AdminShell.tsx`, `apps/web/src/components/admin/JourneyEditor.tsx`.

**`apps/web/src/server/`:**

- Purpose: All Worker-side backend logic, Cloudflare binding access, auth, validation, and HTTP API routing.
- Contains: Domain modules (`journeys.ts`, `inquiries.ts`, `inquiry-email.ts`, `media.ts`, `siteMedia.ts`, `auth.ts`, `preview.ts`, `env.ts`, `errors.ts`, `deployment.ts`, `approved-admins.ts`), Vitest `cloudflare:workers` mock (`cloudflare-workers.mock.ts`), and `api/` HTTP router and endpoint modules.
- Key files: `apps/web/src/server/api/router.ts`, `apps/web/src/server/auth.ts`, `apps/web/src/server/env.ts`, `apps/web/src/server/journeys.ts`, `apps/web/src/server/inquiries.ts`, `apps/web/src/server/media.ts`, `apps/web/src/server/siteMedia.ts`.

**`apps/web/src/server/api/routes/`:**

- Purpose: Modular HTTP route handlers registered in `apps/web/src/server/api/router.ts`.
- Contains: Public handlers (`inquiries.ts`, `journeys.ts`, `site-media.ts`, `media/[key].ts`), auth handlers (`auth/me.ts`, `auth/logout.ts`, `auth/sign-in/google.ts`, `auth/callback/google.ts`), and admin CRUD handlers (`admin/journeys/`, `admin/inquiries/`, `admin/media/`, `admin/site-media/`).
- Key files: `apps/web/src/server/api/routes/inquiries.ts`, `apps/web/src/server/api/routes/media/[key].ts`, `apps/web/src/server/api/routes/admin/journeys/index.ts`, `apps/web/src/server/api/routes/admin/journeys/[slug].ts`.

**`apps/web/src/db/` and `apps/web/drizzle/`:**

- Purpose: Drizzle ORM SQLite schema definitions for Cloudflare D1, seeding logic, and SQL migration files.
- Contains: Table definitions (`schema.ts`, `auth.ts`), `createDb` factory (`client.ts`), `ensureSeededJourneys` (`seed.ts`), migration verification tests, and sequential `.sql` migrations (`0000_strong_kat_farrell.sql` through `0007_rename_featured_journey_eyebrow.sql`).
- Key files: `apps/web/src/db/schema.ts`, `apps/web/src/db/auth.ts`, `apps/web/src/db/client.ts`, `apps/web/src/db/seed.ts`.

**`apps/web/src/content/`:**

- Purpose: Shared leaf domain types, static fallback data, media slot registry, and client/server shared validation constants.
- Contains: Journey types and default Iberia journey (`journeys/types.ts`, `journeys/across-iberia.ts`, `journeys/index.ts`), named site media slots and URL/srcSet helpers (`media.ts`, `mediaKey.ts`), and inquiry length/email constants (`inquiry.ts`).
- Key files: `apps/web/src/content/journeys/types.ts`, `apps/web/src/content/journeys/across-iberia.ts`, `apps/web/src/content/media.ts`, `apps/web/src/content/inquiry.ts`.

**`apps/web/src/i18n/`:**

- Purpose: Zero-dependency trilingual localization (`en`, `zh-Hans`, `zh-Hant`).
- Contains: Locale metadata and path helpers (`config.ts`), Solid context provider (`context.tsx`), dot-path translator and `Intl` formatters (`translator.ts`), and strict parity dictionaries (`dictionaries/en.ts`, `dictionaries/zh-Hans.ts`, `dictionaries/zh-Hant.ts`, `dictionaries/index.ts`).
- Key files: `apps/web/src/i18n/config.ts`, `apps/web/src/i18n/context.tsx`, `apps/web/src/i18n/dictionaries/en.ts`.

**`apps/web/src/lib/`:**

- Purpose: Client-side reactive stores, SEO head/structured-data helpers, theme controller, and test-safe router hooks.
- Contains: `journeysStore.ts`, `siteMediaStore.ts`, `SeoHead.tsx`, `seo.ts`, `theme.ts`, `router-hooks.ts`, `inquiry-link.ts`.
- Key files: `apps/web/src/lib/SeoHead.tsx`, `apps/web/src/lib/seo.ts`, `apps/web/src/lib/journeysStore.ts`, `apps/web/src/lib/siteMediaStore.ts`.

**`packages/ui/src/`:**

- Purpose: Shared design tokens, `@layer` base stylesheets, and brand-agnostic UI primitives consumed directly as TypeScript/CSS source by `@albatross/web`.
- Contains: `components/BrandMark.tsx`, `components/Button.tsx`, `components/SectionHeading.tsx`, `styles/layers.css`, `styles/reset.css`, `styles/tokens.primitives.css`, `styles/tokens.semantic.css`, `styles/base.css`, `styles/a11y.css`, `styles/index.css`.
- Key files: `packages/ui/src/index.ts`, `packages/ui/src/styles/tokens.semantic.css`, `packages/ui/src/styles/layers.css`.

**`apps/web/public/`:**

- Purpose: Static assets served directly by Cloudflare Workers Assets.
- Contains: Cloudflare asset header rules (`_headers`), static fallback `/robots.txt`, web manifest (`manifest.webmanifest`), favicons/app icons, editorial WebP photography (`images/`), and branded `1200x630` OG JPEG cards (`images/og/*-v1.jpg`).
- Key files: `apps/web/public/_headers`, `apps/web/public/images/og/home-v1.jpg`, `apps/web/public/manifest.webmanifest`.

## Key File Locations

**Entry Points:**

- `apps/web/src/middleware.ts`: Ordered Solid Start middleware chain (CSP, security headers, robots, admin SSR guard, OG preview transform, SSR journeys preload, API router).
- `apps/web/src/server-render-setup.tsx`: Server-side TanStack Router creation and route preloading before SSR stream rendering.
- `apps/web/src/client-setup.ts`: Client-side route preloading prior to Solid `hydrate()`.
- `apps/web/src/Document.tsx`: Root HTML document template (`<html>`, `<head>`, preloads, theme script, `<HydrationScript />`, `#public-journeys` payload).
- `apps/web/src/App.tsx`: Root `<RouterProvider>` component and owner-free `getBrowserRouter()`.
- `apps/web/src/router.tsx`: `createAppRouter()` factory and TanStack router type registration.
- `apps/web/src/server/api/router.ts`: Compiled regex dispatcher for `/sitemap.xml` and all `/api/*` endpoints.
- `infra/alchemy.run.ts`: Cloudflare infrastructure stack and local `workerd` dev runner.

**Configuration:**

- `package.json`: Root workspace scripts and `pnpm check` gate.
- `pnpm-workspace.yaml`: Workspace members (`apps/*`, `packages/*`, `infra`) and dependency overrides.
- `tsconfig.base.json` / `tsconfig.json`: Strict TypeScript 7 compiler baseline and project references.
- `apps/web/vite.config.ts`: Vite 8, TanStack Router plugin (`autoCodeSplitting: true`), Solid Start plugin, and `cloudflare:workers` external config.
- `apps/web/vitest.config.ts`: Vitest 5 `unit`, `integration-node` and `integration-dom` projects and `cloudflare:workers` mock alias.
- `apps/web/drizzle.config.ts`: Drizzle SQLite migration generator configuration.
- `.oxlintrc.json` / `.oxfmtrc.json`: Type-aware linter and formatter configuration.
- `DESIGN.md`: Visual design token and WCAG contrast specification validated via `pnpm lint:design`.

**Core Logic:**

- `apps/web/src/server/env.ts`: Multi-source Cloudflare binding and Effect `Config` extraction.
- `apps/web/src/server/auth.ts`: Per-request Better Auth Google OAuth, allowlist verification, and `protectAdminPages` middleware.
- `apps/web/src/server/journeys.ts`: Journey `effect/Schema` validation, D1 CRUD, and `JourneyRepository`.
- `apps/web/src/server/inquiries.ts`: Inquiry `effect/Schema` validation, D1 CRUD, and `InquiryRepository`.
- `apps/web/src/server/inquiry-email.ts`: Cloudflare Email Service inquiry notifications.
- `apps/web/src/server/media.ts`: R2 media upload/list/get/delete and image transform parameter parsing.
- `apps/web/src/server/siteMedia.ts`: Site media slot overrides, `effect/Schema` validation, and `SiteMediaRepository`.
- `apps/web/src/server/errors.ts`: `Data.TaggedError` domain errors and `domainErrorToResponse`.

**Testing:**

- `apps/web/src/App.hydration.integration.test.tsx`: SSR-to-client hydration integrity tests.
- `apps/web/src/middleware.integration.test.ts`: Security header, CSP nonce, robots, and middleware chain tests.
- `apps/web/src/pages/a11y.integration.test.tsx`: Automated `axe-core` WCAG accessibility checks across public and admin pages.
- `apps/web/src/server/api/routes/admin/admin-api.integration.test.ts`: Admin HTTP endpoint integration tests.
- `apps/web/src/server/*.test.ts`: Unit tests for `deployment`, `env`, `inquiries`, `journeys`, `media`, `preview`, `siteMedia`.
- `apps/web/src/server/*.integration.test.ts`: Database, bucket and route tests for `auth`, `inquiries`, `journeys`, `media`, `preview`, `siteMedia`.
- `apps/web/src/i18n/i18n.test.ts`: Dictionary key parity, locale path and formatter tests.
- `apps/web/src/i18n/i18n.integration.test.tsx`: `I18nProvider` rendering tests.
- `apps/web/src/dialog-test-utils.ts`: jsdom `<dialog>` polyfill helper for modal/drawer tests.
- `apps/web/src/dom-test-setup.ts`: Cleanup and state reset shared by all jsdom test files.
- `apps/web/src/head-test-utils.ts`: Reads `hreflang` links from `<head>` in page tests.
- `apps/web/src/components/admin/admin-test-fixtures.ts`: Sample data shared by the admin test files.

## Naming Conventions

**Files:**

- **Solid components & pages:** PascalCase `.tsx` (`HomePage.tsx`, `SiteHeader.tsx`, `JourneyEditor.tsx`, `SeoHead.tsx`, `BrandMark.tsx`).
- **TanStack route wrappers:** lowercase kebab-case `.tsx` matching URL segments (`about.tsx`, `inquire.tsx`, `index.tsx`), `$param.tsx` for dynamic segments (`$slug.tsx`), and `__root.tsx` for the root layout.
- **API route handlers:** lowercase kebab-case `.ts` (`site-media.ts`, `inquiries.ts`), `index.ts` for collection endpoints, and `[param].ts` for dynamic segments (`[slug].ts`, `[id].ts`, `[key].ts`, `[slot].ts`).
- **Server modules, utilities, stores, and i18n dictionaries:** camelCase or kebab-case `.ts` (`journeysStore.ts`, `siteMediaStore.ts`, `router-hooks.ts`, `inquiry-email.ts`, `approved-admins.ts`, `zh-Hans.ts`, `zh-Hant.ts`).
- **Tests:** Co-located unit tests `<subject>.test.ts(x)` (`routeGeometry.test.ts`, `seo.test.ts`) and integration tests `<subject>.integration.test.ts(x)` (`HomePage.integration.test.tsx`, `JourneyEditor.integration.test.tsx`).
- **Migrations:** Zero-padded sequential SQL files (`0000_strong_kat_farrell.sql` .. `0007_rename_featured_journey_eyebrow.sql`).

**Directories:**

- Lowercase singular or domain-plural names (`components/`, `pages/`, `routes/`, `server/`, `content/`, `db/`, `i18n/`, `lib/`, `styles/`).
- Locale URL folders in `apps/web/src/routes/` use lowercase URL prefixes (`zh-hans/`, `zh-hant/`), whereas dictionary files in `apps/web/src/i18n/dictionaries/` use canonical BCP 47 casing (`zh-Hans.ts`, `zh-Hant.ts`).

## Where to Add New Code

**New Public Page:**

- Page component: `apps/web/src/pages/<Name>Page.tsx` (render `<SeoHead pathname="/<path>" ... />` and use `useI18n()`).
- Route wrappers (all 3 locales required):
  - `apps/web/src/routes/<path>.tsx`
  - `apps/web/src/routes/zh-hans/<path>.tsx`
  - `apps/web/src/routes/zh-hant/<path>.tsx`
- Copy & SEO wiring:
  - Add matching keys to `apps/web/src/i18n/dictionaries/en.ts`, `zh-Hans.ts`, and `zh-Hant.ts`.
  - Register unprefixed path in `STATIC_ROUTES` in `apps/web/src/server/api/sitemap.ts` and `previewCard` in `apps/web/src/lib/seo.ts`.
- Tests: Add route coverage to `apps/web/src/pages/a11y.integration.test.tsx` and co-located `<Name>Page.integration.test.tsx`.

**New Admin View:**

- Page component: `apps/web/src/pages/admin/Admin<Name>Page.tsx` wrapped in `<AdminShell activePath="/admin/<path>">` with `<SeoHead noindex ... />`.
- Route wrapper: `apps/web/src/routes/admin/<path>.tsx` (automatically protected by `protectAdminPages` in `apps/web/src/server/auth.ts`).
- Navigation entry: Add item to `ADMIN_NAV_ITEMS` in `apps/web/src/components/admin/AdminShell.tsx` if top-level.
- Admin components: Place supporting editors/tables under `apps/web/src/components/admin/` and give each component its own `<Name>.integration.test.tsx` next to it, with shared sample data in `admin-test-fixtures.ts`.

**New HTTP API Endpoint:**

- Domain logic & `effect/Schema` validation: `apps/web/src/server/<domain>.ts` (plus `<domain>.test.ts` for pure rules and `<domain>.integration.test.ts` for database and route checks).
- Route handler: `apps/web/src/server/api/routes/<path>.ts` (or `apps/web/src/server/api/routes/admin/<path>.ts` calling `requireAdmin(event)` and returning `Cache-Control: no-store`).
- Router registration: Import and add `compileRoute("/api/...", handler)` in `API_ROUTES` inside `apps/web/src/server/api/router.ts`.

**New Database Table or Column:**

- Schema: Update `apps/web/src/db/schema.ts` (or `apps/web/src/db/auth.ts` for Better Auth tables).
- Migration: Run `pnpm db:generate` to emit the next numbered SQL file in `apps/web/drizzle/` (applied automatically by Alchemy D1 migrations configured in `infra/alchemy.run.ts:39`).
- Tests: Add migration/query tests in `apps/web/src/db/` as `*.integration.test.ts`.

**New Shared UI Primitive or CSS Token:**

- Shared Solid primitive: `packages/ui/src/components/<Name>.tsx`, exported from `packages/ui/src/index.ts`.
- Design tokens: Define raw scales in `packages/ui/src/styles/tokens.primitives.css` and semantic aliases in `packages/ui/src/styles/tokens.semantic.css`; update `DESIGN.md` and run `pnpm lint:design`.
- App-specific styles: Add rules inside `@layer components` or `@layer utilities` in `apps/web/src/styles/components.css` (public) or `apps/web/src/styles/admin.css` (admin).

**New Site Media Slot:**

- Registry: Add slot ID and default static image in `SITE_MEDIA_SLOTS` in `apps/web/src/content/media.ts`.
- Consumption: Read via `useSiteMediaSlot("<slot>")` or `useSiteMedia()` from `apps/web/src/lib/siteMediaStore.ts` and resolve alt text with `resolveMediaAlt`.

**New Infrastructure Binding:**

- Provisioning: Declare the resource and wire `Website.env` in `infra/alchemy.run.ts`.
- Types & extractor: Add the binding type to `apps/web/src/cloudflare-workers.d.ts` and add a safe extractor helper in `apps/web/src/server/env.ts`.

## Special Directories

**`apps/web/src/routeTree.gen.ts`:**

- Purpose: Auto-generated TanStack Solid Router route manifest.
- Generated: Yes (by `@tanstack/router-plugin/vite` during Vite dev/build).
- Committed: Yes (never edit manually; excluded from lint/format checks).

**`apps/web/drizzle/`:**

- Purpose: Immutable SQL migration history applied to Cloudflare D1 by Alchemy.
- Generated: Yes (via `pnpm db:generate` or hand-authored SQL migrations).
- Committed: Yes.

**`apps/web/dist/`:**

- Purpose: Production Vite 8 client and SSR bundles produced by `pnpm build`.
- Generated: Yes.
- Committed: No (ignored in `.gitignore`).

**`infra/.alchemy/`:**

- Purpose: Local Alchemy v2 state and `workerd` runtime metadata for `dev` stage.
- Generated: Yes (by `pnpm dev` / `pnpm infra:dev`).
- Committed: No (ignored via `.alchemy/` in `.gitignore`).

**`.output/`, `.wrangler/`, `apps/web/.tanstack/`:**

- Purpose: Local build/tooling caches (including legacy `.output/` build artifacts if present locally).
- Generated: Yes.
- Committed: No (`.output/` and `.wrangler/` are ignored in `.gitignore`).

**`.worktrees/`:**

- Purpose: Isolated Git worktrees for parallel development.
- Generated: Yes (manual/agent workflow).
- Committed: No (explicitly ignored in `.gitignore`).

---

_Structure analysis: 2026-12-25_
