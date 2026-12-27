# Tasks

## 1. Approval and baseline

- [x] 1.1 Verify that the write protection, notification and contract changes are complete
- [x] 1.2 Obtain approval for the new workspace, binding changes and architecture, and record it in proposal.md
- [x] 1.3 Record staging status codes, headers and response times for public pages and operations, and verify the capture contains no private data (`staging-baseline.json`)

## 2. API Worker

- [x] 2.1 Create `apps/api` with TypeScript, test projects and scripts, include it in root commands, and verify an empty Worker passes `pnpm check`
- [x] 2.2 Move server, database, auth, migration files and their tests without edits, and verify the same test count passes
- [x] 2.3 Implement public operations with `HttpApiBuilder`, and verify contract fixtures, media streams, HEAD, 304 and edge caching
- [x] 2.4 Implement auth operations, and verify sign-in, callback, session, revocation and logout with cookies intact
- [x] 2.5 Implement admin operations, and verify access denial and every existing admin test
- [x] 2.6 Move write admission and the notification schedule, and verify their existing tests through the new entry point
- [x] 2.7 Move cover previews, and verify valid, missing and undecodable covers

## 3. Website

- [x] 3.1 Forward `/api/*` and cover previews through the binding, and verify method, body, address, cookies and client address arrive unchanged
- [x] 3.2 Return 503 with `no-store` when the binding fails, and verify it in an integration test
- [x] 3.3 Load journeys through the binding, and verify all three locales render with and without the API, including SEO metadata, hydration and axe
- [x] 3.4 Protect admin pages using `/api/auth/me`, and verify valid, missing, revoked and unavailable sessions
- [x] 3.5 Build the sitemap from the public journey operation, and verify published, draft and unavailable cases
- [x] 3.6 Remove server dependencies and files from `apps/web`, and verify with an import test that no database, auth or secret code remains in its build

## 4. Infrastructure

- [x] 4.1 Declare the API Worker without a public address, move private bindings and the cron, and verify inferred types show no private binding on the website
- [x] 4.2 Update stage names, required configuration checks, README and `AGENTS.md`, and verify them against `deployment.test.ts` and the final layout
- [x] 4.3 Run `pnpm infra:plan` for staging, and verify that the database, bucket and auth secret are neither replaced nor deleted (plan on 2026-12-27: secret and bucket unchanged, database only updated)

## 5. Integration

- [x] 5.1 Run `pnpm check`, and verify it passes without warnings and record suite times before and after (before: 614 tests, unit 4.6 s, integration 18.1 s; after: 667 tests, unit 5.6 s, integration 19.1 s)
- [x] 5.2 Run `pnpm dev`, and verify pages, sign-in, media upload, inquiry and schedule on port 8787 (local sign-in is not configured, so sign-in and upload were checked on staging instead; confirmed by the maintainer on staging on 2026-12-27)
- [x] 5.3 After approval to deploy, compare staging with the baseline, and verify that the API has no public address and data counts are unchanged (no public address and unchanged pages checked by request; data confirmed by the maintainer on staging on 2026-12-27)
