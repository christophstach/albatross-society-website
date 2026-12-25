---
last_mapped_commit: 3e184255e66a3c0244c05a3b32eff8fcef37b080
last_mapped_at: 2026-12-25
---

# External Integrations

**Analysis Date:** 2026-12-25

## APIs & External Services

**Identity & OAuth:**

- Google OAuth 2.0 (`https://accounts.google.com`) - Exclusive authentication provider for the `/admin` workspace.
  - SDK/Client: `better-auth` (`better-auth/minimal`) + `@better-auth/drizzle-adapter` in `apps/web/src/server/auth.ts`; browser login flow initiated in `apps/web/src/pages/admin/AdminLoginPage.tsx` (enforces redirect origin strictly equals `https://accounts.google.com`).
  - Auth: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, and `ADMIN_EMAILS` intersected with hardcoded `approvedAdminEmails` in `apps/web/src/server/approved-admins.ts`.

**Transactional Email:**

- Cloudflare Email Service (`SendEmail` binding) - Dispatches concierge notification emails on guest inquiry submission (`POST /api/inquiries` in `apps/web/src/server/api/routes/inquiries.ts`).
  - SDK/Client: Cloudflare `INQUIRY_EMAIL` Worker binding declared via `Cloudflare.Email.SendEmail` in `infra/alchemy.run.ts`, extracted by `extractEmailBinding` in `apps/web/src/server/env.ts`, and invoked in `apps/web/src/server/inquiry-email.ts` (`from: concierge@albatross-society.com`, `to: inquiryRecipient` from `apps/web/src/server/approved-admins.ts`, `replyTo` set to guest email). Executed asynchronously via `waitUntil` when available.
  - Auth: Managed Cloudflare Worker binding (no external API keys or SMTP credentials).

**Image Transformation:**

- Cloudflare Images (`ImagesBinding`) - On-demand image resizing, quality tuning, and AVIF/WebP/JPEG content negotiation for R2-backed media at `/api/media/:key` (`apps/web/src/server/api/routes/media/[key].ts`) and fixed `1200x630` JPEG Open Graph social cover previews at `/images/og/covers/(across-iberia|journeys)-v1/:key.jpg` (`apps/web/src/server/preview.ts`).
  - SDK/Client: Cloudflare `IMAGES` Worker binding declared via `Cloudflare.Images.Images("IMAGES")` in `infra/alchemy.run.ts` and extracted by `extractImagesBinding` in `apps/web/src/server/env.ts`.
  - Auth: Managed Cloudflare Worker binding.

**External Fonts, Analytics & Third-Party CDNs:**

- None. Fonts are self-hosted via `@fontsource-variable/inter` and `@fontsource-variable/newsreader` (`apps/web/src/styles/index.css`, `apps/web/src/Document.tsx`). Concierge phone/WhatsApp and WeChat contact details in `apps/web/src/components/ConciergeChannels.tsx` are static informational channels with no external SDKs. Strict CSP in `apps/web/src/middleware.ts` restricts `default-src`, `script-src`, `font-src`, and `connect-src` to `'self'`.

## Data Storage

**Databases:**

- Cloudflare D1 (SQLite)
  - Connection: `DB` Cloudflare Worker binding declared via `Cloudflare.D1.Database("Database")` in `infra/alchemy.run.ts` (`albatross-society-db` in production, `albatross-society-db-staging` in staging) and extracted per request via `extractD1Binding` in `apps/web/src/server/env.ts`.
  - Client: Drizzle ORM (`drizzle-orm/d1`) initialized per request in `apps/web/src/db/client.ts`.
  - Schema & Migrations: Application tables (`journeys`, `inquiries`, `site_media`) in `apps/web/src/db/schema.ts` and Better Auth tables (`auth_user`, `auth_session`, `auth_account`, `auth_verification`, `auth_rate_limit`) in `apps/web/src/db/auth.ts`. SQL migrations live in `apps/web/drizzle/` (`0000`–`0007`), tracked in `drizzle_migrations` and applied automatically by Alchemy (`infra/alchemy.run.ts`). Default journey data auto-seeds via `apps/web/src/db/seed.ts`.

**File Storage:**

- Cloudflare R2 Object Storage
  - Connection: `MEDIA` Cloudflare Worker binding declared via `Cloudflare.R2.Bucket("MediaBucket")` in `infra/alchemy.run.ts` (`albatross-society-media` in production, `albatross-society-media-staging` in staging) and extracted via `extractR2Binding` in `apps/web/src/server/env.ts`.
  - Implementation: `apps/web/src/server/media.ts` validates and stores WebP, JPEG, PNG, and AVIF uploads up to 10 MB with `Cache-Control: public, max-age=31536000, immutable` (falls back to an in-memory `Map` when `MEDIA` is absent in unit tests). Static site assets in `apps/web/public/**` are served via the Worker `ASSETS` binding.

**Caching:**

- Cloudflare Workers Edge Cache (`caches.default`)
  - Implementation: Transformed media responses from `GET /api/media/:key` (`apps/web/src/server/api/routes/media/[key].ts`) are cached in `globalThis.caches?.default` using normalized `(w, q, f)` URL keys, `ETag` / `If-None-Match` (`304 Not Modified`), `Vary: Accept` for negotiated formats, and `waitUntil` background writes.
  - Static asset caching rules (`max-age=31536000, immutable` for `/assets/*`, `max-age=86400, stale-while-revalidate=604800` for `/images/*`) are configured in `apps/web/public/_headers`.

## Authentication & Identity

**Auth Provider:**

- Google OAuth 2.0 via Better Auth (`better-auth/minimal` + `@better-auth/drizzle-adapter`)
  - Implementation: `apps/web/src/server/auth.ts` instantiates Better Auth per request using the request's D1 binding (`transaction: false` for D1 compatibility).
  - Security Controls:
    - Dual-layer admin email allowlist: Google account must have `email_verified === true` and match both `approvedAdminEmails` (`apps/web/src/server/approved-admins.ts`) and the `ADMIN_EMAILS` environment variable.
    - OAuth provider tokens (`accessToken`, `refreshToken`, `idToken`) are stripped in `databaseHooks.account.create.before` so only identity linkage is persisted.
    - Origin validation enforces `Origin` header match on mutating requests and `origin === betterAuthUrl`.
    - Database-backed rate limiting (`auth_rate_limit` table, keyed on `cf-connecting-ip`) limits `/sign-in/social` to 5 requests per 60 seconds.
    - Account linking and automatic session refresh are disabled; admin routes (`/admin`, `/admin/*` except `/admin/login`) are guarded by `protectAdminPages` middleware in `apps/web/src/middleware.ts`.

## Monitoring & Observability

**Error Tracking:**

- None (no Sentry, Bugsnag, Datadog, or third-party error monitoring SDK integrated).

**Logs:**

- Minimal Effect structured logging (`Effect.logError` in `apps/web/src/server/inquiry-email.ts` when inquiry notification email delivery fails), captured by Cloudflare Workers runtime logging.

## CI/CD & Deployment

**Hosting:**

- Cloudflare Workers with Static Assets (`Cloudflare.Website.Vite` in `infra/alchemy.run.ts`). Worker-first routing (`assets.runWorkerFirst`) intercepts `/robots.txt`, `/sitemap.xml`, `/api/*`, `/admin`, `/admin/*`, and `/images/og/covers/*`.
- Stages & Domains (`apps/web/src/server/deployment.ts`):
  - `production`: `albatross-society-website` worker on `https://albatross-society.com`.
  - `staging`: `albatross-society-website-staging` worker on `https://staging.albatross-society.com` (with `X-Robots-Tag: noindex, nofollow` and `Disallow: /` enforced by `apps/web/src/middleware.ts`).
  - `dev`: Local `workerd` via Alchemy on `http://localhost:8787`.
- Infrastructure State: Remote Cloudflare state (`Cloudflare.state()`) for `staging` and `production`; local state (`State.localState()` in `infra/.alchemy/`) for `dev`.

**CI Pipeline:**

- GitHub Actions:
  - `.github/workflows/ci.yml` - Runs `pnpm check` (format, type-aware lint, `DESIGN.md` lint, TypeScript typecheck, Vitest + `axe-core` tests, and Vite build) on every push to `main` and pull request.
  - `.github/workflows/deploy.yml` - Runs `pnpm check` then deploys via `pnpm --filter @albatross/infra exec alchemy deploy --stage "$ALCHEMY_STAGE" --yes --no-input`. Pushes to `main` automatically deploy to `staging` (unless `vars.DEPLOY_PAUSED == 'true'`); `workflow_dispatch` supports explicit `staging` or `production` deployments scoped to GitHub Environments.
- Dependency Management: Renovate (`renovate.json`) runs weekly on Mondays (`Europe/Berlin`), pins GitHub Action digests, groups ecosystem updates (SolidJS, TanStack, Effect, TypeScript/Oxlint, Better Auth, Drizzle, Cloudflare/Alchemy, Fontsource), and auto-merges passing non-major updates.

## Environment Configuration

**Required env vars:**

- Cloudflare & Alchemy deployment: `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, `ALCHEMY_STAGE`, `ALCHEMY_STATE`.
- OAuth & Admin authorization: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `ADMIN_EMAILS`, `BETTER_AUTH_URL`, `BETTER_AUTH_SECRET` (auto-generated via `Alchemy.makeRandom("BetterAuthSecret")` in `infra/alchemy.run.ts`).
- Site & Stage configuration: `CUSTOM_DOMAIN`, `STAGING_CUSTOM_DOMAIN` (CI var), `SITE_URL`, `VITE_SITE_URL`, `VITE_DEPLOY_STAGE`, `DEPLOY_PAUSED` (CI var).
- Worker Bindings (provisioned by Alchemy): `DB` (D1), `MEDIA` (R2), `IMAGES` (Cloudflare Images), `INQUIRY_EMAIL` (Cloudflare SendEmail), `ASSETS`.

**Secrets location:**

- Local template: `.env.example` exists at the repository root (local `.env` files are gitignored and never committed).
- Remote deployments: Stored in GitHub Actions Environment Secrets (`.github/workflows/deploy.yml`), wrapped with `Redacted.make(...)` in `infra/alchemy.run.ts`, and persisted to Cloudflare Worker secrets and Alchemy's Cloudflare state store.

## Webhooks & Callbacks

**Incoming:**

- `GET /api/auth/callback/google` (`apps/web/src/server/api/routes/auth/callback/google.ts` -> `googleCallback` in `apps/web/src/server/auth.ts`) - Google OAuth 2.0 authorization callback handled by Better Auth. Maps unauthorized email rejections (`email_not_found`) to `/admin/login?error=unauthorized`.

**Outgoing:**

- None. The application does not emit HTTP webhooks; outbound side effects are limited to Cloudflare Email Service notifications (`apps/web/src/server/inquiry-email.ts`) and browser OAuth redirects to `https://accounts.google.com` (`apps/web/src/pages/admin/AdminLoginPage.tsx`).

---

_Integration audit: 2026-12-25_
