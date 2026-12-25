---
last_mapped_commit: 3e184255e66a3c0244c05a3b32eff8fcef37b080
last_mapped_at: 2026-12-25
---

# Codebase Concerns

**Analysis Date:** 2026-12-25

## Tech Debt

**Unused Effect-TS Repository Layers & Domain Error Converters:**

- Issue: Effect v4 `Context.Service` / `Layer` abstractions and typed error converters are defined across server modules (`JourneyRepository`, `JourneyRepositoryLive`, `decodeJourneyInputEffect` in `apps/web/src/server/journeys.ts`; `InquiryRepository`, `InquiryRepositoryLive`, `decodeCreateInquiryEffect`, `decodeUpdateInquiryEffect` in `apps/web/src/server/inquiries.ts`; `SiteMediaRepository`, `SiteMediaRepositoryLive`, `decodeSiteMediaInputEffect` in `apps/web/src/server/siteMedia.ts`; `CloudflareBindings`, `CloudflareBindingsLive` in `apps/web/src/server/env.ts`; `domainErrorToResponse` in `apps/web/src/server/errors.ts`), but none of the HTTP route handlers under `apps/web/src/server/api/routes/` use them. Route handlers call raw imperative `async`/`await` functions and hand-craft `Response.json(...)` responses instead.
- Files: `apps/web/src/server/journeys.ts`, `apps/web/src/server/inquiries.ts`, `apps/web/src/server/siteMedia.ts`, `apps/web/src/server/env.ts`, `apps/web/src/server/errors.ts`, `apps/web/src/server/api/routes/**/*.ts`
- Impact: Dual APIs (imperative + Effect) must be maintained in parallel, drift over time, and emit unused `Context.Service` registrations into the SSR worker bundle (`apps/web/dist/server/server.js`).
- Fix approach: Either wire HTTP handlers through a shared Effect runner using the repository layers and `domainErrorToResponse`, or remove the unused repository/layer wrappers and keep `effect/Schema` validation only.

**Monolithic Admin Components and Stylesheets:**

- Issue: Several admin UI modules and global CSS files have grown very large with tightly coupled concerns: `apps/web/src/components/admin/JourneyEditor.tsx` (2,101 lines), `apps/web/src/components/admin/RouteMapBuilder.tsx` (836 lines), `apps/web/src/components/admin/MediaManager.tsx` (718 lines), `apps/web/src/components/admin/InquiryList.tsx` (688 lines), `apps/web/src/components/admin/ImageUploadField.tsx` (491 lines), `apps/web/src/styles/components.css` (2,852 lines), and `apps/web/src/styles/admin.css` (2,205 lines).
- Files: `apps/web/src/components/admin/JourneyEditor.tsx`, `apps/web/src/components/admin/RouteMapBuilder.tsx`, `apps/web/src/components/admin/MediaManager.tsx`, `apps/web/src/components/admin/InquiryList.tsx`, `apps/web/src/components/admin/ImageUploadField.tsx`, `apps/web/src/styles/components.css`, `apps/web/src/styles/admin.css`
- Impact: High cognitive load, brittle edits when touching one step or sub-panel, and harder isolated unit testing.
- Fix approach: Split `JourneyEditor.tsx` into per-step subcomponents (Basics, Route & Map, Inclusions, SEO & Publish) plus a shared form-state module; split `components.css` and `admin.css` by feature/section.

**Dead Code and Unreferenced Public Assets:**

- Issue: `apps/web/src/components/IberiaDirectory.tsx` is never imported anywhere in the repository. `apps/web/src/components/IberiaRouteMap.tsx` is a legacy wrapper imported only by `apps/web/src/pages/HomePage.test.tsx`. Three unreferenced image files remain in `apps/web/public/images/`: `hero-iberia-golf.jpg` (~185 KB), `iberia-gastronomy-wine.webp` (~72 KB), and `iberia-gastronomy-wine-sm.webp` (~37 KB).
- Files: `apps/web/src/components/IberiaDirectory.tsx`, `apps/web/src/components/IberiaRouteMap.tsx`, `apps/web/src/pages/HomePage.test.tsx`, `apps/web/public/images/hero-iberia-golf.jpg`, `apps/web/public/images/iberia-gastronomy-wine.webp`, `apps/web/public/images/iberia-gastronomy-wine-sm.webp`
- Impact: Confuses contributors about active components and deploys ~294 KB of dead static assets.
- Fix approach: Remove `IberiaDirectory.tsx`, migrate the test in `HomePage.test.tsx` to `RouteMap` directly and remove `IberiaRouteMap.tsx`, and delete the unreferenced images.

**Duplicated Client Helpers Across Components:**

- Issue: Identical helper functions are copy-pasted across multiple components: `extractErrorMessage` (5 copies), `formatFileSize` (2 copies), `handleBeforeUnload` (3 copies), and theme hex constants `#0d1612` / `#f7f4ee` (2 copies).
- Files: `apps/web/src/components/admin/JourneyEditor.tsx`, `apps/web/src/components/admin/MediaManager.tsx`, `apps/web/src/components/admin/InquiryList.tsx`, `apps/web/src/components/admin/ImageUploadField.tsx`, `apps/web/src/pages/admin/AdminDashboardPage.tsx`, `apps/web/src/components/InquiryForm.tsx`, `apps/web/src/Document.tsx`, `apps/web/src/lib/theme.ts`
- Impact: Bug fixes or formatting/i18n changes must be applied in up to five places.
- Fix approach: Extract shared utilities into `apps/web/src/components/admin/utils.ts` and `apps/web/src/lib/theme.ts`.

**Legacy Content & Geometry Runtime Shims:**

- Issue: Production components carry hard-coded shims for older D1 seed data: `apps/web/src/components/RouteMap.tsx` detects `LEGACY_IBERIA_LANDMASS_PREFIX` to substitute map paths and hardcodes `STOP_MEDIA_BY_ID` (`lisbon`, `algarve`, `andalusia`, `valencia`), while `apps/web/src/pages/journeys/JourneyDetailPage.tsx` special-cases `ACROSS_IBERIA_JOURNEY` `metaTitle`/`metaDescription`. Meanwhile `apps/web/drizzle/0006_refresh_across_iberia_copy.sql` and `apps/web/drizzle/0007_rename_featured_journey_eyebrow.sql` mix `WHERE ... LIKE` data updates into schema migrations.
- Files: `apps/web/src/components/RouteMap.tsx`, `apps/web/src/pages/journeys/JourneyDetailPage.tsx`, `apps/web/drizzle/0006_refresh_across_iberia_copy.sql`, `apps/web/drizzle/0007_rename_featured_journey_eyebrow.sql`
- Impact: Couples generic journey rendering to one specific slug and hides discrepancies between D1 data and static fallback files.
- Fix approach: Verify staging/production D1 rows match the updated schema and copy, then retire the runtime shims and move future content updates out of schema migrations.

**Silent In-Memory Fallback for Missing R2 Binding:**

- Issue: When `MEDIA` (`R2Bucket`) is undefined, `apps/web/src/server/media.ts` falls back silently to a module-level `inMemoryMediaStore` `Map`. `POST /api/admin/media` (`apps/web/src/server/api/routes/admin/media/index.ts`) returns `201 Created` rather than `503 Service Unavailable`.
- Files: `apps/web/src/server/media.ts`, `apps/web/src/server/api/routes/admin/media/index.ts`, `apps/web/src/server/api/routes/admin/media/[key].ts`, `apps/web/src/server/siteMedia.ts`
- Impact: A misconfigured Cloudflare binding would appear to accept uploads while losing assets across Worker isolates.
- Fix approach: Require an explicit `R2Bucket` binding in non-test environments and return `503` when `MEDIA` is unavailable, keeping the in-memory store strictly for unit tests or an explicit dev flag.

## Known Bugs

**`apiRouterMiddleware` Omits `context` and `env`, Disabling `waitUntil` Background Execution:**

- Symptoms: Background email notifications on inquiry submission and Cloudflare edge-cache writes on transformed images execute synchronously on the request critical path instead of using `ctx.waitUntil(...)`.
- Files: `apps/web/src/server/api/router.ts`, `apps/web/src/server/api/routes/inquiries.ts`, `apps/web/src/server/api/routes/media/[key].ts`
- Trigger: `apiRouterMiddleware` builds `apiEvent` with only `{ request, params, locals }`, dropping `event.context` and `event.env`. Both `inquiries.ts` (line 32) and `media/[key].ts` (line 161) check `event.context?.cloudflare?.context?.waitUntil`, which is always `undefined`, forcing them into the synchronous `await` fallback.
- Workaround: Forward `context` and `env` on `apiEvent` in `apps/web/src/server/api/router.ts` (or use Cloudflare Workers' `waitUntil` via the Start request event if exposed) and add router unit tests.

**Duplicating a Journey Silently Drops `coverImage`:**

- Symptoms: Clicking "Duplicate" on any journey with a custom cover image creates a draft copy with `coverImage: null`.
- Files: `apps/web/src/pages/admin/AdminDashboardPage.tsx`
- Trigger: `handleDuplicate` (lines 136–167) serializes all journey fields into `POST /api/admin/journeys` except `coverImage: journey.coverImage ?? null`.
- Workaround: Re-attach the cover image manually in `JourneyEditor` after duplicating.

**Deleting the Last Journey Triggers Automatic Re-Seeding of `across-iberia`:**

- Symptoms: If an admin deletes all journeys from the database, `across-iberia` silently reappears on the very next public or admin journey read.
- Files: `apps/web/src/db/seed.ts`, `apps/web/src/server/journeys.ts`
- Trigger: `ensureSeededJourneys(db)` checks `SELECT id FROM journeys LIMIT 1` on every read (`listPublicJourneys`, `listAllJourneys`, `getPublicJourneyBySlug`, etc.) and inserts `ACROSS_IBERIA_JOURNEY` whenever the table is empty.
- Workaround: Keep at least one journey row in `journeys` or seed once via a migration / explicit bootstrap flag instead of on read.

**Admin Login Misclassifies `429 Too Many Requests` as "Not Configured":**

- Symptoms: An admin hitting Better Auth's `/sign-in/social` rate limit (5 requests / 60 s) sees the "unavailable / not configured" error instead of a rate-limit notice.
- Files: `apps/web/src/pages/admin/AdminLoginPage.tsx`, `apps/web/src/server/auth.ts`
- Trigger: Line 45 of `AdminLoginPage.tsx` maps `response.status === 503 || response.status === 429` to `setError("not_configured")`.
- Workaround: Add a dedicated `rate_limited` error key and localized message in `apps/web/src/i18n/dictionaries/*`.

**Admin "View" Links Return 404 for Draft Journeys:**

- Symptoms: Clicking "View" in the dashboard table or "View Public Page" in the journey editor for a `draft` journey opens a 404 page.
- Files: `apps/web/src/pages/admin/AdminDashboardPage.tsx`, `apps/web/src/pages/admin/journeys/AdminEditJourneyPage.tsx`, `apps/web/src/server/journeys.ts`
- Trigger: Public queries exclude `status = "draft"`, while admin pages unconditionally render `<a href="/journeys/${slug}">` regardless of status.
- Workaround: Disable or hide the public view link for drafts, or implement an authenticated preview mode.

**Scroll-Reveal Elements Can Stay Invisible After Client-Side Navigation to Code-Split Routes:**

- Symptoms: Navigating client-side from an already-loaded route to a lazy-loaded route chunk can leave `[data-reveal]` elements stuck at `opacity: 0`.
- Files: `apps/web/src/routes/__root.tsx`, `apps/web/src/styles/components.css`, `apps/web/vite.config.ts`
- Trigger: `AppLayout` in `__root.tsx` adds `.has-reveal` to `<html>` on first load and scans `document.querySelectorAll("[data-reveal]")` synchronously when `location().pathname` changes. Because `@tanstack/router-plugin` enables `autoCodeSplitting: true`, lazy route chunks can resolve and mount `[data-reveal]` nodes after the effect has already run.
- Workaround: Re-observe via a `MutationObserver` on `#main-content` or bind reveal observation inside a dedicated directive/hook on mounted elements.

**Unhandled D1 Failure in `loadJourneys` Middleware Breaks SSR Fallback:**

- Symptoms: If D1 throws on `/`, `/journeys`, or `/journeys/*`, SSR fails with an unhandled error instead of falling back to static `JOURNEYS`.
- Files: `apps/web/src/middleware.ts`, `apps/web/src/lib/journeysStore.ts`
- Trigger: `loadJourneys` in `apps/web/src/middleware.ts` awaits `listPublicJourneys(createDb(binding))` without a `try/catch` block.
- Workaround: Wrap the D1 read in `try/catch`, log the failure, and let `useJourneys()` fall back to static `JOURNEYS`.

## Security Considerations

**Public Inquiry Endpoint Lacks Rate Limiting and Anti-Spam Protection:**

- Risk: Anyone can script high-volume `POST /api/inquiries` requests, flooding D1 storage and exhausting Cloudflare Email Service quotas / spamming the concierge inbox.
- Files: `apps/web/src/server/api/routes/inquiries.ts`, `apps/web/src/server/inquiry-email.ts`, `apps/web/src/components/InquiryForm.tsx`
- Current mitigation: Schema validation caps field lengths (`MAX_NAME_LENGTH`, `MAX_EMAIL_LENGTH`, `MAX_MESSAGE_LENGTH`) and validates email syntax (`CreateInquiryPayloadSchema`).
- Recommendations: Add Cloudflare Turnstile (or a D1/Rate-Limiting-binding per-IP rate limit), an `Origin` header check, and a honeypot field before persisting or emailing.

**Media Upload Validates Client MIME Type Only (No Magic-Byte Inspection):**

- Risk: `uploadMedia` trusts the browser-supplied `file.type` header without checking magic bytes, allowing disguised non-image payloads to be stored in R2 under image extensions and causing image-transform failures.
- Files: `apps/web/src/server/media.ts`, `apps/web/src/server/api/routes/admin/media/index.ts`
- Current mitigation: `requireAdmin` restricts uploads to authenticated admins; `MAX_MEDIA_FILE_SIZE` caps uploads at 10 MB; public serving sets `X-Content-Type-Options: nosniff`.
- Recommendations: Sniff magic bytes (`RIFF..WEBP`, `FFD8FF`, `89504E47`, `ftypavif`) before writing to R2 and derive extension/content-type from the verified signature.

**Hardcoded Personal Admin & Recipient Emails in Git:**

- Risk: Personal email addresses are committed in source control (`approvedAdminEmails` and `inquiryRecipient`), exposing personal PII in Git history and requiring code edits + redeploys to rotate admins or the inquiry inbox.
- Files: `apps/web/src/server/approved-admins.ts`, `apps/web/src/server/auth.ts`, `apps/web/src/server/inquiry-email.ts`, `infra/alchemy.run.ts`
- Current mitigation: Runtime `ADMIN_EMAILS` env var is intersected with `approvedAdminEmails` as defense in depth.
- Recommendations: Move `inquiryRecipient` and the admin allowlist entirely to deployment configuration/secrets (`ADMIN_EMAILS`, `INQUIRY_RECIPIENT`) or an admin-managed D1 table.

**Relaxed CSP Directives (`style-src 'unsafe-inline'` and `img-src https:`):**

- Risk: While `script-src` uses strict per-request nonces, `style-src 'self' 'unsafe-inline'` permits inline style injection and `img-src 'self' data: https:` permits loading images from any HTTPS host.
- Files: `apps/web/src/middleware.ts`, `apps/web/public/_headers`
- Current mitigation: Per-request script nonces, `object-src 'none'`, `base-uri 'none'`, `form-action 'self'`, `frame-ancestors 'self'`, and `isSafeImageUrl` URL validation on admin-saved media.
- Recommendations: Audit inline `style` attributes (e.g., SVG/progress bindings) to evaluate nonce-based or hash-based `style-src`, and restrict `img-src` origins if external HTTPS image URLs are not needed beyond Google avatar hosts (`lh3.googleusercontent.com`).

**Silent Exception Swallowing in Auth, Email, and Preview Paths:**

- Risk: `requireAdmin` (`apps/web/src/server/auth.ts`), `servePreview` (`apps/web/src/server/preview.ts`), and `notifyInquiry` (`apps/web/src/server/inquiry-email.ts`) swallow or discard exception details (`catch {}` / `Effect.catch(() => Effect.logError("..."))`), obscuring auth outages, email delivery failures, and potential abuse patterns.
- Files: `apps/web/src/server/auth.ts`, `apps/web/src/server/inquiry-email.ts`, `apps/web/src/server/preview.ts`, `apps/web/src/server/api/routes/media/[key].ts`
- Current mitigation: Generic 503/fallback responses prevent leaking stack traces to clients.
- Recommendations: Emit structured server logs containing the error cause, route/operation name, and correlation/record ID while keeping client responses generic.

**Outbound `fetch(fallback)` Path in `servePreview`:**

- Risk: When `env.ASSETS.fetch` is unavailable, `apps/web/src/server/preview.ts` executes `fetch(new URL("/images/og/...", getSiteUrl(env)))`, which in non-Cloudflare SSR environments or misconfigured `SITE_URL` setups performs an external HTTP request to production or triggers a self-fetch loop.
- Files: `apps/web/src/server/preview.ts`
- Current mitigation: Path segment is matched by a tight regex (`across-iberia|journeys`).
- Recommendations: Only fall back to `assets.fetch` or return a `302` redirect to `/images/og/<card>-v1.jpg` instead of proxying via `fetch(fallback)`.

## Performance Bottlenecks

**Admin CSS Bundled Into Every Public Page Load:**

- Problem: Public visitors download and parse all 2,205 lines of admin-only CSS on initial render.
- Files: `apps/web/src/styles/index.css`, `apps/web/src/styles/admin.css`, `apps/web/src/App.tsx`
- Cause: `apps/web/src/styles/index.css` unconditionally `@import "./admin.css";` and is imported directly by `apps/web/src/App.tsx`.
- Improvement path: Remove `@import "./admin.css";` from `styles/index.css` and import `./admin.css` only inside `apps/web/src/components/admin/AdminShell.tsx` and `apps/web/src/pages/admin/AdminLoginPage.tsx` (which are code-split by TanStack Router).

**Redundant D1 Round-Trip on Every Journey Read (`ensureSeededJourneys`):**

- Problem: Every public homepage, journeys page, journey detail page, sitemap request, and admin journey API call runs an extra `SELECT id FROM journeys LIMIT 1` before the real query.
- Files: `apps/web/src/db/seed.ts`, `apps/web/src/server/journeys.ts`
- Cause: `ensureSeededJourneys(db)` is awaited at the start of every read function in `apps/web/src/server/journeys.ts`.
- Improvement path: Seed the initial journey via a Drizzle SQL migration (using `INSERT OR IGNORE`) and remove runtime `ensureSeededJourneys` checks from request paths.

**Per-Request `betterAuth(...)` Initialization Overhead:**

- Problem: Every admin page load and admin API call instantiates a full `betterAuth(...)` instance and `drizzleAdapter(...)`.
- Files: `apps/web/src/server/auth.ts`
- Cause: `authContext()` reconstructs the Better Auth configuration on every request because D1 bindings are request-scoped and `googleEmail` is captured in a per-request closure.
- Improvement path: Keep lightweight session cookie verification fast or cache static Better Auth config pieces where compatible with Cloudflare Workers request isolation.

**No SSR Hydration for Customized Site Media & Hardcoded Hero Preload:**

- Problem: Whenever an admin customizes any site media slot (especially `home.hero`), SSR still renders `DEFAULT_SITE_MEDIA` and `<link rel="preload" as="image" href="/images/hero-iberia-golf.webp">`, then client hydration fetches `/api/site-media` and swaps the `<img>` source—causing double image downloads and an LCP flash.
- Files: `apps/web/src/lib/siteMediaStore.ts`, `apps/web/src/Document.tsx`, `apps/web/src/middleware.ts`
- Cause: Only `publicJourneys` is loaded in `apps/web/src/middleware.ts` and serialized in `Document.tsx`; `siteMedia` is fetched client-side only.
- Improvement path: Load `getSiteMediaMap(db)` in SSR middleware (or route loaders), inject it into `Document.tsx` so `<link rel="preload">` targets the active hero URL, and hydrate `siteMediaStore` synchronously from the SSR snapshot.

**Repeated `JSON.parse()` of `#public-journeys` on Client Calls:**

- Problem: Every call to `useJourneys()` on the client re-reads and re-parses the inline `<script id="public-journeys">` JSON text.
- Files: `apps/web/src/lib/journeysStore.ts`
- Cause: Lines 54–59 call `JSON.parse(serialized)` directly inside `useJourneys()` instead of initializing `cachedJourneys` once from the DOM script tag.
- Improvement path: Parse `#public-journeys` once (guarded with `try/catch`) into `cachedJourneys` on first client read, and refresh via `/api/journeys` when navigating from routes that did not embed the snapshot.

**Missing Database Indexes on `inquiries` and `journeys`:**

- Problem: Filtered/ordered queries on `inquiries` (`WHERE status = ? ORDER BY created_at DESC`) and `journeys` (`WHERE status != 'draft' ORDER BY sort_order, created_at`) perform full table scans.
- Files: `apps/web/src/db/schema.ts`, `apps/web/drizzle/0000_strong_kat_farrell.sql`
- Cause: Neither table defines secondary indexes beyond `journeys.slug` unique index and primary keys.
- Improvement path: Add Drizzle migration creating indexes on `inquiries(status, created_at)` and `journeys(status, sort_order, created_at)`.

## Fragile Areas

**SolidJS 2 + TanStack Router Hydration Key Alignment:**

- Files: `apps/web/src/App.tsx`, `apps/web/src/server-render-setup.tsx`, `apps/web/src/lib/journeysStore.ts`, `apps/web/src/App.hydration.test.tsx`
- Why fragile: Hydration parity relies on subtle workarounds—`runWithOwner(null, () => createAppRouter())` in `App.tsx` and registering a no-op `createEffect` on the server in `journeysStore.ts`—so adding reactive primitives above `<RouterProvider>` or conditionally calling hooks on server vs. client can silently break hydration keys.
- Safe modification: Keep server and client hook registration trees identical, avoid reactive reads at module/root scope during hydration, and run `apps/web/src/App.hydration.test.tsx` after any router or root-layout edits.
- Test coverage: `App.hydration.test.tsx` tests `/` parity and mobile drawer mount, but does not test hydration on `/journeys/:slug`, localized `/zh-hans/*` routes, or routes with `#public-journeys` injected.

**Multi-File Coupling for Public Routes & OG Previews:**

- Files: `apps/web/src/routes/**`, `apps/web/src/server/api/sitemap.ts`, `apps/web/src/lib/seo.ts`, `apps/web/src/server/preview.ts`, `infra/alchemy.run.ts`
- Why fragile: Adding a public page or custom OG card requires manual updates across 3 locale route trees (`routes/`, `routes/zh-hans/`, `routes/zh-hant/`), `STATIC_ROUTES` in `sitemap.ts`, `previewCard()` in `seo.ts`, the hardcoded regex in `preview.ts`, and `runWorkerFirst` in `infra/alchemy.run.ts`. Missing any one causes silent SEO/sitemap/OG regressions.
- Safe modification: Check all six locations whenever adding or renaming a public route.
- Test coverage: `HomePage.test.tsx` verifies the current 7 static routes in `sitemap.xml`, but no test enforces parity between `routeTree.gen.ts`, `STATIC_ROUTES`, and `previewCard()`.

**Client vs. Server Validation Drift in `RouteMapBuilder`:**

- Files: `apps/web/src/components/admin/RouteMapBuilder.tsx`, `apps/web/src/server/journeys.ts`
- Why fragile: `parseMapConfigJson` in `RouteMapBuilder.tsx` only checks top-level field types and casts `parsed as JourneyMapConfig`, whereas `JourneyMapPayloadSchema` on the server strictly validates each stop's numeric coordinates, `labelAnchor`, `routeLength >= 0`, and all three `ariaLabel` locales.
- Safe modification: Reuse a shared `effect/Schema` decoder or mirror all nested checks on the client.
- Test coverage: `admin.test.tsx` checks basic malformed JSON, not nested schema mismatches.

**Unchecked R2 Media Deletion Against Database References:**

- Files: `apps/web/src/server/api/routes/admin/media/[key].ts`, `apps/web/src/server/media.ts`, `apps/web/src/components/admin/MediaManager.tsx`
- Why fragile: Deleting a media asset removes the R2 object immediately without verifying whether any `site_media` slot or `journeys` row (`coverImage` or `stops[*].image`) still references its key, causing broken `<img>` tags on live pages.
- Safe modification: Query `site_media` and `journeys` before deleting, or require explicit confirmation listing affected references.
- Test coverage: `admin-api.test.ts` tests deletion in isolation without active DB references.

**Strict Stage/Domain Coupling in Deployment Resolution:**

- Files: `apps/web/src/server/deployment.ts`, `infra/alchemy.run.ts`, `.github/workflows/deploy.yml`
- Why fragile: `resolveDeployment` hardcodes `albatross-society.com` and throws for any non-dev stage other than `production` or `staging`, preventing ad-hoc preview deployments without modifying core deployment logic.
- Safe modification: Update `deployment.ts`, `deployment.test.ts`, `alchemy.run.ts`, and `.github/workflows/deploy.yml` together when changing domain or stage naming.
- Test coverage: `apps/web/src/server/deployment.test.ts` covers `dev`, `staging`, and `production` rules.

## Scaling Limits

**Unpaginated Admin Inquiries Query & Client-Side Filtering:**

- Current capacity: Suitable for hundreds of inquiries; all rows are fetched on every dashboard load (`AdminDashboardPage.tsx`) and inquiry workspace load (`InquiryList.tsx`).
- Limit: Above ~1,000–5,000 rows, `GET /api/admin/inquiries` payload size, D1 row reads, and client-side filtering/rendering degrade noticeably.
- Scaling path: Add cursor/offset pagination, server-side search (`q`), and a lightweight count endpoint (or `SELECT status, COUNT(*) ... GROUP BY status`) for `AdminDashboardPage.tsx`.

**Full-Bucket Recursive R2 Listing:**

- Current capacity: Single R2 `list({ limit: 1000 })` page handles up to 1,000 assets in one call.
- Limit: Beyond 1,000 objects, `collectR2Assets` (`apps/web/src/server/media.ts`) recursively fetches every page sequentially into Worker memory on every admin Media page and `ImageUploadField` picker open, risking Worker CPU/memory limits and slow UI loads.
- Scaling path: Expose cursor pagination on `GET /api/admin/media` or index uploaded media metadata in D1.

**Inline Full-Catalog JSON Snapshot in SSR HTML (`#public-journeys`):**

- Current capacity: Minimal overhead with 1–5 journeys.
- Limit: As the journey catalog grows (dozens of multi-stop localized journeys with SVG map geometries), embedding the entire `Journey[]` JSON inside every `/`, `/journeys`, and `/journeys/*` HTML response inflates TTFB and HTML transfer size.
- Scaling path: Embed only summary card fields on `/` and `/journeys`, and only the single matched journey on `/journeys/:slug`.

## Dependencies at Risk

**Alchemy v2 Pre-Release Beta (`2.0.0-beta.88`):**

- Risk: `alchemy`, `@alchemy.run/cloudflare`, and `@alchemy.run/frontend-frameworks` are pinned to an exact beta version in `infra/package.json` and manage production Cloudflare state, D1, R2, Images, Email, and Worker builds.
- Impact: Pre-GA breaking changes in resource schemas or state serialization can disrupt deployments (`pnpm deploy`) or require state migration.
- Migration plan: Track Alchemy v2 releases closely, test upgrades against the `staging` stage with `pnpm infra:plan` first, and migrate to stable `2.x` once released.

**Pre-Release Router & Testing Stack (`@tanstack/solid-router@^2.0.0-rc.12`, `@solidjs/testing-library@1.0.0-rc.2`):**

- Risk: Core routing and component test utilities are on release candidates (`apps/web/package.json`), and `@tanstack/router-plugin@^1.170.1` (v1) generates `apps/web/src/routeTree.gen.ts` for `@tanstack/solid-router` v2 RC.
- Impact: Minor updates can introduce SSR/hydration regressions or route-tree codegen incompatibilities.
- Migration plan: Pin exact versions or verify `App.hydration.test.tsx` and full `pnpm check` on every Renovate bump; upgrade both packages to stable GA releases when available.

**Patched TypeScript 7 / `@effect/tsgo` / `oxlint-tsgolint` Coupling:**

- Risk: Root `package.json` runs `prepare: effect-tsgo patch --typescript --oxlint` against `typescript@^7.1.2`, `@effect/tsgo@^0.79.0`, `oxlint@^1.98.0`, and exact-pinned `oxlint-tsgolint@7.1.2000`.
- Impact: Any asynchronous version drift among these four packages can break `pnpm install`, `pnpm typecheck`, or `pnpm lint` across local environments and CI.
- Migration plan: Group these four packages in a single Renovate group in `renovate.json` so they are updated and tested atomically.

**Pre-1.0 Drizzle ORM / Drizzle Kit (`drizzle-orm@^0.45.4`, `drizzle-kit@^0.31.11`):**

- Risk: Pre-1.0 schema/migration changes and tight coupling with `@better-auth/drizzle-adapter@^1.7.31`.
- Impact: Incompatible minor updates can break D1 SQL generation or Better Auth adapter queries.
- Migration plan: Keep `drizzle-orm`, `drizzle-kit`, and `@better-auth/drizzle-adapter` upgrades paired with full `auth.test.ts` and migration test verification.

## Missing Critical Features

**Anti-Spam / Rate Limiting on Public Inquiry Submissions:**

- Problem: `POST /api/inquiries` (`apps/web/src/server/api/routes/inquiries.ts`) has no bot protection or rate limiting despite writing to D1 and sending real emails.
- Blocks: Safe exposure to high-traffic marketing campaigns without risking inbox flooding or D1 spam cleanup.

**Structured Error Tracking & Operational Observability:**

- Problem: No error reporting pipeline or structured request logging exists across SSR middleware, D1 queries, R2/Images transforms, auth checks, or email notifications.
- Blocks: Rapid root-cause diagnosis of production 5xx errors, failed inquiry emails, or OAuth lockouts.

**Admin Draft Preview Workflow:**

- Problem: Admins cannot preview draft journeys on the real public template before setting `status = "published"`.
- Blocks: Editorial sign-off on layout, localized copy, photography, and interactive maps before going live.

**Media Asset Usage Tracking & Safe-Delete Guard:**

- Problem: The Media Library (`apps/web/src/components/admin/MediaManager.tsx`, `apps/web/src/server/api/routes/admin/media/[key].ts`) neither shows where an uploaded image is used nor blocks/warns on deleting an in-use asset.
- Blocks: Safe media library cleanup without risking broken production images.

## Test Coverage Gaps

**Custom API Router Middleware Untested:**

- What's not tested: `apiRouterMiddleware` route matching, `:param` URI decoding, trailing-slash normalization, `HEAD` fallback, `404`/`405` handling, and `context`/`env` propagation.
- Files: `apps/web/src/server/api/router.ts`
- Risk: Routing regressions and dropped event properties (such as the current missing `context`/`env` bug) pass CI undetected.
- Priority: High

**No Automated Accessibility or Page-Level Tests for Admin Workspace Routes:**

- What's not tested: `apps/web/src/pages/a11y.test.tsx` covers public pages only; none of `/admin`, `/admin/login`, `/admin/inquiries`, `/admin/media`, `/admin/journeys/new`, or `/admin/journeys/$slug` run `axe-core`, and wrapper pages (`AdminEditJourneyPage.tsx`, `AdminNewJourneyPage.tsx`, `AdminMediaPage.tsx`, `AdminInquiriesPage.tsx`) lack unit tests.
- Files: `apps/web/src/pages/a11y.test.tsx`, `apps/web/src/pages/admin/journeys/AdminEditJourneyPage.tsx`, `apps/web/src/pages/admin/journeys/AdminNewJourneyPage.tsx`, `apps/web/src/pages/admin/AdminMediaPage.tsx`, `apps/web/src/pages/admin/AdminInquiriesPage.tsx`
- Risk: Admin accessibility or route-wiring regressions go unnoticed.
- Priority: Medium

**No Real-Browser E2E Tests or Painted Contrast Audits:**

- What's not tested: All tests execute in `jsdom`; `apps/web/src/pages/a11y.test.tsx` explicitly disables `color-contrast`; no Playwright or `workerd` integration suite verifies real SSR streaming + hydration, `[data-reveal]` transitions across lazy routes, Google OAuth cookies/redirects, or real D1/R2/Images bindings.
- Files: `apps/web/src/pages/a11y.test.tsx`, `apps/web/vitest.config.ts`, `.github/workflows/ci.yml`
- Risk: Browser-only bugs (scroll-reveal race, CSS contrast issues, cookie/CSP header edge cases, Cloudflare Workers runtime incompatibilities) can reach staging/production.
- Priority: High

**Middleware Pipeline & `loadJourneys` Error Handling Untested:**

- What's not tested: `apps/web/src/middleware.test.ts` tests only `middlewares[0]` (`securityAndRobotsMiddleware`), leaving `loadJourneys` (including D1 error handling) and full middleware ordering untested.
- Files: `apps/web/src/middleware.ts`, `apps/web/src/middleware.test.ts`
- Risk: Middleware ordering or D1 outage regressions can break public SSR pages.
- Priority: Medium

**Shared UI Package (`@albatross/ui`) and Theme Hook Untested Directly:**

- What's not tested: `packages/ui` has no `test` script or unit tests for `BrandMark`, `Button`, or `SectionHeading`; `apps/web/src/lib/theme.ts` (`useTheme`, `cycleTheme`, `localStorage`, `theme-color` meta sync) has no unit tests.
- Files: `packages/ui/package.json`, `packages/ui/src/components/BrandMark.tsx`, `packages/ui/src/components/Button.tsx`, `packages/ui/src/components/SectionHeading.tsx`, `apps/web/src/lib/theme.ts`
- Risk: Shared primitive or theme-toggle regressions only surface indirectly (or not at all).
- Priority: Low

**Monolithic Catch-All Test File (`HomePage.test.tsx`):**

- What's not tested: Not an absence of assertions, but 1,286 lines covering 12 unrelated modules (`HomePage`, `IberiaRouteMap`, `InquiryForm`, `FaqAccordion`, `SiteHeader`, `PrivacyPage`, `journeysStore`, `JourneyDetailPage`, `NotFoundPage`, `sitemap.xml`, `AdminLoginPage`, `siteMediaStore`).
- Files: `apps/web/src/pages/HomePage.test.tsx`
- Risk: Slower triage and harder maintenance as coverage grows; splitting tests alongside their source modules improves discoverability.
- Priority: Low

---

_Concerns audit: 2026-12-25_
