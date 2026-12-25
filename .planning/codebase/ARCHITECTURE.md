---
last_mapped_commit: 3e184255e66a3c0244c05a3b32eff8fcef37b080
last_mapped_at: 2026-12-25
---

<!-- refreshed: 2026-12-25 -->

# Architecture

**Analysis Date:** 2026-12-25

## System Overview

```text
┌─────────────────────────────────────────────────────────────────────────┐
│                     Cloudflare Workers Edge Runtime                     │
│                Managed by Alchemy v2 (`infra/alchemy.run.ts`)           │
├─────────────────────────────────────────────────────────────────────────┤
│  Start Middleware Pipeline (`apps/web/src/middleware.ts`)               │
│  1. `securityAndRobotsMiddleware` (CSP nonce, security headers, robots) │
│  2. `protectAdminPages` (`apps/web/src/server/auth.ts`)                 │
│  3. `servePreview` (`apps/web/src/server/preview.ts` — OG derivatives)  │
│  4. `loadJourneys` (D1 SSR snapshot into `event.locals.publicJourneys`) │
│  5. `apiRouterMiddleware` (`apps/web/src/server/api/router.ts`)         │
├───────────────────────────────────┬─────────────────────────────────────┤
│  SSR & Client SPA Shell           │  HTTP JSON & Binary API             │
│  `apps/web/src/Document.tsx`      │  `apps/web/src/server/api/routes/`  │
│  `apps/web/src/server-render-     │  - Public (`/api/journeys`,         │
│    setup.tsx`                     │    `/api/inquiries`, `/api/media`,  │
│  `apps/web/src/client-setup.ts`   │    `/api/site-media`, `/sitemap.xml`)│
│  `apps/web/src/App.tsx`           │  - Auth (`/api/auth/*`)             │
│  TanStack Solid Router (`routes/`)│  - Admin (`/api/admin/*`)           │
├───────────────────────────────────┼─────────────────────────────────────┤
│  Presentation & UI Layer          │  Domain Services & Validation       │
│  - Pages (`apps/web/src/pages/`)  │  - `apps/web/src/server/journeys.ts`│
│  - Components (`components/`)     │  - `apps/web/src/server/inquiries.ts`│
│  - i18n (`apps/web/src/i18n/`)    │  - `apps/web/src/server/media.ts`   │
│  - Stores (`apps/web/src/lib/`)   │  - `apps/web/src/server/siteMedia.ts`│
│  - Shared UI (`packages/ui/src/`) │  - `apps/web/src/server/auth.ts`    │
│                                   │  - `apps/web/src/server/env.ts`     │
└───────────────────────────────────┴──────────────────┬──────────────────┘
                                                       │
                                                       ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                    Cloudflare Bindings & Persistence                    │
│  D1 + Drizzle ORM (`apps/web/src/db/`) · R2 (`MEDIA`) · Images (`IMAGES`)│
│  Email Service (`INQUIRY_EMAIL`) · Edge Cache (`caches.default`)        │
└─────────────────────────────────────────────────────────────────────────┘
```

## Component Responsibilities

| Component                   | Responsibility                                                                                                                                                                                    | File                                                                                                      |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| Infrastructure stack        | Declares Cloudflare Worker (`Cloudflare.Website.Vite`), D1 database with migrations, R2 media bucket, Images binding, Email Service binding, secrets, and stage-aware state                       | `infra/alchemy.run.ts`                                                                                    |
| Deployment resolver         | Enforces `production` / `staging` / `dev` naming, custom domain, `SITE_URL`, and Alchemy state invariants                                                                                         | `apps/web/src/server/deployment.ts`                                                                       |
| Request middleware pipeline | Applies per-request CSP nonces, security headers, `/robots.txt`, admin page redirect guards, OG cover transforms, SSR journey preloading, and API routing                                         | `apps/web/src/middleware.ts`                                                                              |
| API router                  | Matches compiled regex route patterns for `/sitemap.xml` and `/api/*` and dispatches `GET`/`HEAD`/`POST`/`PUT`/`PATCH`/`DELETE` handlers                                                          | `apps/web/src/server/api/router.ts`                                                                       |
| Document shell              | Renders root `<html>` with resolved locale `<html lang>`, font preloads, theme init inline script (nonce-signed), hero preload, `<HydrationScript />`, and `#public-journeys` JSON script         | `apps/web/src/Document.tsx`                                                                               |
| SSR & client bootstrap      | Instantiates TanStack Solid Router with memory history on server and preloads matched lazy route chunks before hydration on client                                                                | `apps/web/src/server-render-setup.tsx`, `apps/web/src/client-setup.ts`, `apps/web/src/App.tsx`            |
| Root route layout           | Wraps all routes in `<I18nProvider>`, renders global `<SeoHead>`, skip link, conditional public chrome (`SiteHeader`/`SiteFooter`) vs admin passthrough, and scroll-reveal `IntersectionObserver` | `apps/web/src/routes/__root.tsx`                                                                          |
| Domain & DB layer           | Drizzle SQLite schema (`journeys`, `inquiries`, `site_media`, Better Auth tables), per-request `createDb`, auto-seeding, Effect v4 `Schema` validation, and domain services                       | `apps/web/src/db/schema.ts`, `apps/web/src/db/auth.ts`, `apps/web/src/server/*.ts`                        |
| Admin auth service          | Per-request Better Auth Google OAuth flow restricted to hardcoded + env-configured email allowlists, origin verification, and DB-backed rate limiting                                             | `apps/web/src/server/auth.ts`, `apps/web/src/server/approved-admins.ts`                                   |
| Client stores & SEO         | Hydrated public journey cache, client-fetched site media map, theme preference signal, and `useHead`-backed `<SeoHead>` with Open Graph and JSON-LD                                               | `apps/web/src/lib/journeysStore.ts`, `apps/web/src/lib/siteMediaStore.ts`, `apps/web/src/lib/SeoHead.tsx` |
| Shared design system        | Source-only Solid UI primitives (`BrandMark`, `Button`, `SectionHeading`) and `@layer` CSS token cascade                                                                                          | `packages/ui/src/index.ts`, `packages/ui/src/styles/index.css`                                            |

## Pattern Overview

**Overall:** Full-stack monorepo deploying a single edge-rendered SolidJS 2 + TanStack Solid Router SSR application and REST/binary API on Cloudflare Workers via Vite 8 Environment API and Alchemy v2.

**Key Characteristics:**

- **Zero-adapter Cloudflare Vite integration:** Vite 8 + `@solidjs/vite-plugin` in Start mode builds directly into `Cloudflare.Website.Vite` without Nitro or a manual `wrangler.toml`; `cloudflare:workers` is marked external in `apps/web/vite.config.ts` and mocked in `apps/web/vitest.config.ts`.
- **Single middleware entry point for both SSR and API:** All edge logic executes sequentially through the `StartMiddleware[]` array exported from `apps/web/src/middleware.ts`; matched `/api/*` and `/sitemap.xml` requests short-circuit before SSR, while unmatched paths continue into Solid SSR.
- **File-based localized routing with thin route wrappers:** Every public page lives in `apps/web/src/pages/` and is mounted by thin TanStack route wrappers across three URL trees (`/` for `en`, `/zh-hans/*` for `zh-Hans`, `/zh-hant/*` for `zh-Hant`) compiled into `apps/web/src/routeTree.gen.ts`.
- **Static-fallback + live-override content model:** Default journey content (`apps/web/src/content/journeys/across-iberia.ts`) and 11 named site media slots (`apps/web/src/content/media.ts`) provide immediate SSR/offline fallbacks that are overridden by D1 records when bindings are present.
- **Effect v4 validation and typed config/errors:** External JSON payloads are validated with `effect/Schema` (`apps/web/src/server/journeys.ts`, `apps/web/src/server/inquiries.ts`, `apps/web/src/server/siteMedia.ts`), runtime config is read via `effect/Config`, and domain errors use `Data.TaggedError` (`apps/web/src/server/errors.ts`).

## Layers

**Infrastructure Layer (`infra/`):**

- Purpose: Provision Cloudflare D1, R2, Images, Email Service, and the Workers Website deployment across `dev`, `staging`, and `production` stages.
- Location: `infra/alchemy.run.ts`
- Contains: Alchemy v2 resources, `runWorkerFirst` routing rules, binding map (`DB`, `MEDIA`, `IMAGES`, `INQUIRY_EMAIL`, auth secrets), and stage state selection (`State.localState()` vs `Cloudflare.state()`).
- Depends on: `apps/web/src/server/approved-admins.ts`, `apps/web/src/server/deployment.ts`.
- Used by: `pnpm dev`, `pnpm infra:plan`, `pnpm deploy`, `pnpm destroy`.

**Edge Middleware & HTTP Routing Layer (`apps/web/src/middleware.ts`, `apps/web/src/server/api/`):**

- Purpose: Enforce HTTP security headers, per-request CSP nonces, non-production `noindex` / `/robots.txt`, admin page guards, dynamic OG cover rendering, SSR data preloading, and REST/media API dispatch.
- Location: `apps/web/src/middleware.ts`, `apps/web/src/server/api/router.ts`, `apps/web/src/server/api/routes/`
- Contains: Ordered `StartMiddleware` chain and compiled regex route table mapping 17 API/sitemap endpoints to HTTP verb handlers (`APIHandler`).
- Depends on: `apps/web/src/server/*`, `apps/web/src/db/client.ts`.
- Used by: `@solidjs/vite-plugin` Start server runtime on every incoming Worker request matching `runWorkerFirst` or SSR routes.

**Server Domain & Persistence Layer (`apps/web/src/server/`, `apps/web/src/db/`):**

- Purpose: Encapsulate input validation, business rules, authentication, email notification, image transform parameter parsing, and Drizzle D1 / R2 data access.
- Location: `apps/web/src/server/*.ts`, `apps/web/src/db/*.ts`, `apps/web/drizzle/*.sql`
- Contains: Drizzle table schemas (`journeys`, `inquiries`, `site_media`, `auth_*`), `ensureSeededJourneys`, `Effect` schemas/repositories, Better Auth configuration, and Cloudflare binding extractors (`apps/web/src/server/env.ts`).
- Depends on: `apps/web/src/content/*`, `apps/web/src/i18n/*`, `cloudflare:workers`, `drizzle-orm`, `better-auth`, `effect`.
- Used by: Middleware (`apps/web/src/middleware.ts`) and API handlers (`apps/web/src/server/api/routes/**`).

**Application Shell, Routing & Localization Layer (`apps/web/src/routes/`, `apps/web/src/i18n/`, `apps/web/src/lib/`):**

- Purpose: Coordinate SSR/client hydration, URL-driven locale resolution, reactive client state caches, SEO metadata injection, and shared routing utilities.
- Location: `apps/web/src/Document.tsx`, `apps/web/src/App.tsx`, `apps/web/src/router.tsx`, `apps/web/src/routes/`, `apps/web/src/i18n/`, `apps/web/src/lib/`
- Contains: TanStack Solid Router tree, zero-dependency `I18nProvider` + typed dictionaries (`en`, `zh-Hans`, `zh-Hant`), `useJourneys`, `useSiteMedia`, `useTheme`, and `SeoHead`.
- Depends on: `apps/web/src/pages/*`, `apps/web/src/components/*`, `apps/web/src/content/*`.
- Used by: `@solidjs/vite-plugin` Start SSR and client bundles.

**Presentation & Design System Layer (`apps/web/src/pages/`, `apps/web/src/components/`, `packages/ui/src/`):**

- Purpose: Render public marketing pages, interactive journey route maps, inquiry submission flows, and the full admin CMS workspace using semantic CSS tokens.
- Location: `apps/web/src/pages/`, `apps/web/src/components/`, `apps/web/src/styles/`, `packages/ui/src/`
- Contains: Public page components, admin pages (`AdminDashboardPage`, `AdminInquiriesPage`, `AdminMediaPage`, `AdminNewJourneyPage`, `AdminEditJourneyPage`, `AdminLoginPage`), feature components (`JourneyDetail`, `RouteMap`, `InquiryForm`, `AdminShell`, `JourneyEditor`, `RouteMapBuilder`, `MediaManager`, `InquiryList`), and shared UI primitives (`BrandMark`, `Button`, `SectionHeading`) + layered CSS.
- Depends on: `apps/web/src/lib/*`, `apps/web/src/i18n/*`, `apps/web/src/content/*`, `@albatross/ui`.
- Used by: Route wrappers in `apps/web/src/routes/`.

## Data Flow

### Primary Request Path (Public SSR Page)

1. Incoming request hits Cloudflare Worker; `assets.runWorkerFirst` in `infra/alchemy.run.ts` serves static assets directly except for `/robots.txt`, `/sitemap.xml`, `/api/*`, `/admin`, `/admin/*`, and `/images/og/covers/*`.
2. `securityAndRobotsMiddleware` (`apps/web/src/middleware.ts:47`) generates a 16-byte cryptographic CSP nonce, attaches `event.nonce` and `event.locals.cspNonce`, sets base security headers and `Content-Security-Policy`, and adds `X-Robots-Tag: noindex, nofollow` on non-production stages.
3. `protectAdminPages` (`apps/web/src/server/auth.ts:207`) and `servePreview` (`apps/web/src/server/preview.ts:6`) pass non-matching public paths through.
4. `loadJourneys` (`apps/web/src/middleware.ts:103`) checks `stripLocalePrefix(pathname)`; for `/`, `/journeys`, and `/journeys/*`, it queries D1 via `listPublicJourneys(createDb(binding))` (auto-seeding if empty) and stores the array on `event.locals.publicJourneys`.
5. `apiRouterMiddleware` (`apps/web/src/server/api/router.ts:96`) sees no `/api/*` match and calls `next()`.
6. `serverRenderSetup` (`apps/web/src/server-render-setup.tsx:5`) constructs a request-scoped memory-history TanStack Router, calls `await router.load()` to resolve lazy route chunks, and returns `() => <App router={router} />`.
7. `Document` (`apps/web/src/Document.tsx:31`) renders `<html lang>`, preloads fonts/hero image, injects the nonce-signed `THEME_INIT_SCRIPT`, emits `<HydrationScript />`, and serializes `event.locals.publicJourneys` into `<script type="application/json" id="public-journeys">`.
8. `RootComponent` (`apps/web/src/routes/__root.tsx:93`) derives `locale` from pathname, wraps `<Outlet />` in `<I18nProvider>`, and renders `<SiteHeader />`, page component (with `<SeoHead>` calling `useHead`), and `<SiteFooter />`.
9. On the browser, `apps/web/src/client-setup.ts:6` runs `await getBrowserRouter().load()` before Solid `hydrate()`; `useJourneys()` (`apps/web/src/lib/journeysStore.ts:42`) reads `#public-journeys` synchronously to match SSR HTML without hydration mismatch, while `useSiteMedia()` (`apps/web/src/lib/siteMediaStore.ts:121`) fetches `/api/site-media` post-hydration to apply any R2/D1 media slot overrides.

### Inquiry Submission & Email Notification Flow

1. User completes `InquiryForm` (`apps/web/src/components/InquiryForm.tsx:154`), which validates name, email, and message lengths against shared constants in `apps/web/src/content/inquiry.ts` and POSTs JSON to `/api/inquiries`.
2. `apiRouterMiddleware` routes to `POST` in `apps/web/src/server/api/routes/inquiries.ts:7`.
3. Handler validates input via `validateCreateInquiryInput` (backed by `CreateInquiryPayloadSchema` in `apps/web/src/server/inquiries.ts:72`), creates a per-request Drizzle client, and persists the row into D1 `inquiries`.
4. Handler invokes `notifyInquiry(env, record)` (`apps/web/src/server/inquiry-email.ts:26`) using `Cloudflare.Email.SendEmail` (`INQUIRY_EMAIL`), scheduling delivery via `waitUntil` when available and logging via `Effect.logError` without failing the HTTP 201 response if email delivery throws.

### Admin Authentication & CMS Mutation Flow

1. Request to `/admin` or `/admin/*` (except `/admin/login`) hits `protectAdminPages` (`apps/web/src/server/auth.ts:207`), which sets `Cache-Control: no-store` and calls `requireAdmin(event)`. Unauthenticated requests receive a `303` redirect to `/admin/login` (preserving only a validated `?inquiry=<id>` parameter via `apps/web/src/lib/inquiry-link.ts`).
2. `AdminLoginPage` (`apps/web/src/pages/admin/AdminLoginPage.tsx:30`) POSTs to `/api/auth/sign-in/google`, which delegates to Better Auth's Google social flow with `disableRedirect: true` and returns a validated `https://accounts.google.com` URL.
3. Google redirects to `/api/auth/callback/google` (`apps/web/src/server/auth.ts:175`). Better Auth runs `mapProfileToUser` and `databaseHooks` (`account`, `user`, `session`) to verify that `email_verified === true` and the email exists in both `approvedAdminEmails` (`apps/web/src/server/approved-admins.ts`) and `ADMIN_EMAILS`, stripping OAuth tokens before persisting the session in D1 `auth_*` tables.
4. Authenticated admin pages wrap content in `<AdminShell>` (`apps/web/src/components/admin/AdminShell.tsx`), which verifies `/api/auth/me` client-side and communicates with `/api/admin/journeys`, `/api/admin/inquiries`, `/api/admin/media`, and `/api/admin/site-media` (`Cache-Control: no-store`).

### Dynamic Media & OG Image Delivery Flow

1. Admin uploads an image via `POST /api/admin/media` (`apps/web/src/server/api/routes/admin/media/index.ts:19`), validated for MIME type (`webp`, `jpeg`, `png`, `avif`) and 10 MB limit in `apps/web/src/server/media.ts:121`, stored in R2 under a sanitized unique key (`<name>-<base36-ts>-<rand8>.<ext>`).
2. Public images requested from `/api/media/:key?w=...&q=...&f=...` (`apps/web/src/server/api/routes/media/[key].ts:55`) snap widths to `[400, 640, 800, 960, 1200, 1600, 1920]`, negotiate `avif`/`webp`/`jpeg` via `Accept`, check Cloudflare Edge Cache (`caches.default`) and `If-None-Match` ETags, transform streams via the `IMAGES` binding, and fall back to raw R2 bytes on transform errors.
3. Social preview cards at `/images/og/covers/(across-iberia|journeys)-v1/:key.jpg` are intercepted by `servePreview` (`apps/web/src/server/preview.ts:6`), cropped to `1200x630` JPEG via `IMAGES`, or fall back to static `/images/og/*-v1.jpg` via `ASSETS.fetch`.

**State Management:**

- **Server-to-client transfer:** Public journeys are embedded in `<script type="application/json" id="public-journeys">` by `apps/web/src/Document.tsx` and read synchronously on hydration by `apps/web/src/lib/journeysStore.ts`.
- **Client global signals:** Module-level Solid signals in `apps/web/src/lib/journeysStore.ts` (`cachedJourneys`), `apps/web/src/lib/siteMediaStore.ts` (`cachedSiteMedia`), and `apps/web/src/lib/theme.ts` (`themeSignal`, persisted to `localStorage` key `albatross-theme`) manage shared client state with `reset*ForTests()` helpers.
- **Locale context:** `I18nProvider` (`apps/web/src/i18n/context.tsx`) derives `locale` reactively from `useLocation().pathname` and syncs `<html lang>` and `dir` on client navigation.
- **Admin state:** Admin pages (`apps/web/src/pages/admin/**`) manage local signals + `AbortController`-guarded `fetch` effects triggered by `refreshToken` counters.

## Key Abstractions

**Runtime Binding Extractors (`apps/web/src/server/env.ts`):**

- Purpose: Decouple Cloudflare Workers bindings (`DB`, `MEDIA`, `IMAGES`, `INQUIRY_EMAIL`, env strings) from direct `cloudflare:workers` imports so Worker runtime and Vitest tests share identical code paths.
- Examples: `extractRuntimeEnv`, `extractD1Binding`, `extractR2Binding`, `extractImagesBinding`, `extractEmailBinding`, `getSiteConfigEffect`, `getAuthConfigEffect`.
- Pattern: Multi-source fallback (`event.env` → `event.context.cloudflare.env` → `event.request.runtime.cloudflare.env` → `cloudflare:workers`) paired with Effect `ConfigProvider.fromEnvRecord` and `Context.Service` (`SiteConfig`, `CloudflareBindings`).

**Localized Content & Schema Validation (`apps/web/src/content/journeys/types.ts`, `apps/web/src/server/journeys.ts`):**

- Purpose: Represent trilingual domain entities (`LocalizedText = Readonly<Record<Locale, string>>`) and enforce strict structural/safety invariants at the HTTP boundary.
- Examples: `JourneyPayloadSchema`, `CreateInquiryPayloadSchema`, `UpdateInquiryPayloadSchema`, `SiteMediaPayloadSchema`, `isSafeImageUrl`, `isValidMediaKey`.
- Pattern: `effect/Schema` structs with trimmed strings, regex/length checks, custom filters, and normalization helpers producing immutable domain inputs.

**Zero-Dependency Typed i18n (`apps/web/src/i18n/`):**

- Purpose: Provide compile-time-checked translation keys (`TranslationKey` via recursive `LeafPaths<Dictionary>`), path prefixing (`localizePath`, `stripLocalePrefix`), and `Intl` formatters without external runtime packages.
- Examples: `apps/web/src/i18n/dictionaries/index.ts`, `apps/web/src/i18n/translator.ts`, `apps/web/src/i18n/config.ts`, `apps/web/src/i18n/context.tsx`.
- Pattern: Root-level Solid `Context` driven by URL pathname with English fallback for missing keys.

**Optional Router Hooks (`apps/web/src/lib/router-hooks.ts`):**

- Purpose: Allow components (`SiteHeader`, `InquiryForm`, `JourneyDetailPage`, `AdminShell`, `AdminLoginPage`) to read router location/params/navigation safely even when rendered standalone in unit/a11y tests without a router provider.
- Examples: `useOptionalLocation`, `useOptionalParams`, `useOptionalNavigate`, `useReplaceSearchParam`.
- Pattern: Guarded `useRouter({ warn: false })` wrapper returning `undefined` when outside `<RouterProvider>`.

**Declarative Head & Structured Data (`apps/web/src/lib/SeoHead.tsx`, `apps/web/src/lib/seo.ts`):**

- Purpose: Centralize canonical URLs, `hreflang` alternates (`en`, `zh-Hans`, `zh-Hant`, `x-default`), Open Graph / Twitter cards, non-production `noindex, nofollow` enforcement, and Schema.org JSON-LD (`Organization`/`TravelAgency`, `WebSite`, `TouristTrip`, `BreadcrumbList`, `WebPage`/`CollectionPage`/`AboutPage`/`ContactPage`).
- Pattern: Reactive Solid `createMemo` derivations fed into `@solidjs/web`'s `useHead`.

## Entry Points

**Cloudflare Worker / SSR Server:**

- Location: `apps/web/src/middleware.ts`, `apps/web/src/server-render-setup.tsx`, `apps/web/src/Document.tsx`
- Triggers: Every Cloudflare Worker HTTP request not served directly from static assets (and all `runWorkerFirst` paths defined in `infra/alchemy.run.ts:62`).
- Responsibilities: Security headers/CSP nonce generation, auth enforcement, API dispatch, SSR data preloading, and HTML streaming.

**Browser Client Hydration:**

- Location: `apps/web/src/client-setup.ts`, `apps/web/src/App.tsx`
- Triggers: Client bundle execution after SSR HTML load.
- Responsibilities: Preloads active lazy TanStack route outside Solid's hydration owner before `hydrate()` executes, then mounts `<RouterProvider>`.

**Infrastructure CLI:**

- Location: `infra/alchemy.run.ts`
- Triggers: `pnpm dev` / `pnpm infra:dev`, `pnpm infra:plan`, `pnpm deploy`, `pnpm destroy`.
- Responsibilities: Provisions Cloudflare resources, runs D1 SQL migrations from `apps/web/drizzle/`, and starts local `workerd` on port `8787`.

**HTTP API Router:**

- Location: `apps/web/src/server/api/router.ts`
- Triggers: Requests matching `/sitemap.xml` or `/api/*`.
- Responsibilities: Compiles parameterized path patterns, enforces HTTP method matching (returning `404` for unknown `/api/*` paths and `405` for unsupported verbs), and delegates to route modules in `apps/web/src/server/api/routes/`.

## Architectural Constraints

- **Threading / Request Isolation:** Single-threaded Cloudflare Workers isolate model. D1 handles and Better Auth instances are request-scoped and must be instantiated per request (`createDb(binding)` and `authContext(event)` in `apps/web/src/server/auth.ts:34`), never cached across requests.
- **Global State:** Client-side module-level singletons exist in `apps/web/src/App.tsx` (`browserRouter`), `apps/web/src/lib/journeysStore.ts` (`cachedJourneys`, `inFlightRequest`, `hasFetched`), `apps/web/src/lib/siteMediaStore.ts` (`cachedSiteMedia`, `inFlightRequest`, `hasFetched`), and `apps/web/src/lib/theme.ts` (`themeSignal`, `initializedOnClient`). Server-side module-level `Map` fallbacks (`inMemoryMediaStore` in `apps/web/src/server/media.ts:65` and `inMemorySiteMediaStore` in `apps/web/src/server/siteMedia.ts:51`) exist only for tests/dev without R2/D1 bindings.
- **Hydration Synchronization:** `apps/web/src/App.tsx` must create the browser router with `runWithOwner(null, () => createAppRouter())`, `apps/web/src/client-setup.ts` must `await getBrowserRouter().load()` before hydration, and hooks like `useJourneys()` (`apps/web/src/lib/journeysStore.ts:44`) must register `createEffect` symmetrically on server and client so Solid hydration keys stay aligned.
- **SSR Safety:** All shared, route, page, and component modules execute in Workers SSR and must never access `window`, `document`, or `localStorage` at module scope or during synchronous render.
- **CSS Cascade Order:** Every stylesheet must adhere to `@layer reset, tokens, base, components, utilities;` declared first in `packages/ui/src/styles/layers.css` and imported via `apps/web/src/styles/index.css`.
- **Circular Imports:** No circular module cycles detected across `apps/web/src/` or `packages/ui/src/`. Keep `content/` and `i18n/config.ts` leaf modules free of imports from `server/` or `lib/`.
- **Build Externals:** `cloudflare:workers` must remain listed in `environments.ssr.build.rolldownOptions.external` in `apps/web/vite.config.ts` and aliased to `apps/web/src/server/cloudflare-workers.mock.ts` in `apps/web/vitest.config.ts`.

## Anti-Patterns

### Accessing `cloudflare:workers` Directly in Route Handlers or Services

**What happens:** Importing `env` directly from `cloudflare:workers` inside API routes or domain logic instead of reading through `extractRuntimeEnv(event)`.
**Why it's wrong:** Prevents injecting mock D1/R2/Images/Email bindings in Vitest request tests and misses runtime env locations provided by different Worker invocation shapes.
**Do this instead:** Pass `event` to `extractRuntimeEnv(event)` and narrow bindings via `extractD1Binding`, `extractR2Binding`, `extractImagesBinding`, or `extractEmailBinding` from `apps/web/src/server/env.ts`.

### Importing Solid Web APIs from `solid-js/web`

**What happens:** Writing `import { isServer, useHead } from "solid-js/web"`.
**Why it's wrong:** SolidJS 2 splits web runtime exports into `@solidjs/web`; `solid-js/web` imports break typechecking and SSR builds (`jsxImportSource: "@solidjs/web"` in `tsconfig.base.json`).
**Do this instead:** Always import `isServer`, `getRequestEvent`, `useHead`, `HydrationScript`, `render`, `hydrate`, and `Portal` from `@solidjs/web`.

### Adding Public Routes Without Trilingual Mirrors and SEO Wiring

**What happens:** Creating `apps/web/src/routes/new-page.tsx` without creating `apps/web/src/routes/zh-hans/new-page.tsx` and `apps/web/src/routes/zh-hant/new-page.tsx`, or omitting `<SeoHead>` and sitemap registration.
**Why it's wrong:** Switching languages on that page leads to a 404, `hreflang` alternates point to missing URLs, and `/sitemap.xml` omits the page.
**Do this instead:** Implement the page in `apps/web/src/pages/`, mirror thin `createFileRoute` wrappers in `routes/`, `routes/zh-hans/`, and `routes/zh-hant/`, render `<SeoHead>` with `pathname`, and add the unprefixed path to `STATIC_ROUTES` in `apps/web/src/server/api/sitemap.ts` and `previewCard` in `apps/web/src/lib/seo.ts`.

### Reusing D1 or Better Auth Instances Across Requests

**What happens:** Hoisting `const db = createDb(env.DB)` or `const auth = betterAuth(...)` to module scope.
**Why it's wrong:** Cloudflare Workers isolate I/O bindings per request; reusing D1/Auth handles across requests causes cross-request I/O errors and stale configuration.
**Do this instead:** Construct `createDb(binding)` and `authContext(event)` inside each request handler, following `apps/web/src/server/auth.ts:34`.

### Diverging Between Imperative Handlers and Effect Repository Definitions

**What happens:** Modifying validation or query behavior in imperative functions (`listAllJourneys`, `createInquiry`, `upsertSiteMediaSlot`) while ignoring the corresponding Effect `Context.Service` wrappers (`JourneyRepository`, `InquiryRepository`, `SiteMediaRepository`) or `apps/web/src/server/errors.ts`.
**Why it's wrong:** The codebase exports Effect repositories and `domainErrorToResponse` alongside direct async helpers; changing only one path creates drift between Effect-based tests/consumers and HTTP route handlers.
**Do this instead:** Keep `effect/Schema` definitions as the single validation source (`decode*Effect` and `validate*` both delegate to the same `*PayloadSchema`) and keep repository methods thin wrappers around the core persistence functions.

## Error Handling

**Strategy:** Typed boundary validation (`effect/Schema`) and explicit status-coded JSON responses on the server, paired with graceful fallbacks and accessible inline alerts (`role="alert"`) on the client.

**Patterns:**

- **API Input Validation:** Every JSON write endpoint wraps `event.request.json()` in `try/catch` (returning `400`), validates payloads via `effect/Schema` (`validateJourneyInput`, `validateCreateInquiryInput`, `validateUpdateInquiryInput`, `validateSiteMediaInput`), and returns `Response.json({ error }, { status })`.
- **Domain Error Taxonomy:** `apps/web/src/server/errors.ts` defines `Data.TaggedError` classes (`ValidationError` → 400, `UnauthorizedError` → 401, `ForbiddenError` → 403, `NotFoundError` → 404, `ConflictError` → 409, `MediaTooLargeError` → 413, `StorageUnavailableError` → 503) with `domainErrorToResponse`.
- **Auth & Origin Guarding:** `authContext` and `requireAdmin` in `apps/web/src/server/auth.ts` return discriminated `{ ok: true, ... } | { ok: false, response }` results with `Cache-Control: no-store`.
- **Resilient Degraded Modes:** Missing D1 bindings fall back to static `JOURNEYS` (`apps/web/src/server/journeys.ts:327`) and `DEFAULT_SITE_MEDIA` (`apps/web/src/server/siteMedia.ts:154`); Cloudflare Images transform failures fall back to raw R2 media (`apps/web/src/server/api/routes/media/[key].ts:174`) or static OG cards (`apps/web/src/server/preview.ts:36`); inquiry email failures are caught and logged without losing the persisted inquiry (`apps/web/src/server/inquiry-email.ts:57`).

## Cross-Cutting Concerns

**Logging:** Uses `Effect.logError` in server background tasks (such as `apps/web/src/server/inquiry-email.ts:57`) rather than ad-hoc `console.log` statements; no external APM/logging SDK is attached.
**Validation:** All external API bodies are validated with `effect/Schema` in `apps/web/src/server/journeys.ts`, `apps/web/src/server/inquiries.ts`, and `apps/web/src/server/siteMedia.ts`; file uploads check MIME allowlist and 10 MB byte limits in `apps/web/src/server/media.ts`; URL/media keys are sanitized with `isSafeImageUrl` (`apps/web/src/content/media.ts`) and `isValidMediaKey` (`apps/web/src/content/mediaKey.ts`); client forms mirror shared limits from `apps/web/src/content/inquiry.ts`.
**Authentication:** Google-only OAuth via Better Auth + Drizzle SQLite adapter (`apps/web/src/server/auth.ts`), double-gated by hardcoded `approvedAdminEmails` (`apps/web/src/server/approved-admins.ts`) and `ADMIN_EMAILS` env var, enforced at both SSR middleware (`protectAdminPages`) and every `/api/admin/*` route (`requireAdmin`), with same-origin CSRF checks on mutating methods and DB-backed rate limiting on `/sign-in/social`.
**Security Headers & CSP:** Per-request script nonce CSP (`default-src 'self'; script-src 'self' 'nonce-...'`) and strict security headers (`X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy`, `Cross-Origin-Opener-Policy`) applied in `apps/web/src/middleware.ts` and mirrored for static assets in `apps/web/public/_headers`.

---

_Architecture analysis: 2026-12-25_
