# Requirements: Albatross Society — Default Stack Alignment

**Defined:** 2026-12-25
**Core Value:** End-to-end type safety, strict architectural isolation, and production-grade reliability from Cloudflare D1 to the browser

## v1 Requirements

### Tests

- [x] **TEST-01**: A developer can run `pnpm test:unit` for pure logic in Node, without jsdom, a database or a server
- [x] **TEST-02**: `pnpm test:integration` runs the remaining suites, and `pnpm test` still runs everything in CI
- [x] **TEST-03**: Before and after timings for the unit command and the full suite are recorded, split into setup and test time
- [x] **TEST-04**: `HomePage.test.tsx` is split into focused suites next to the code they cover, keeping every unique regression check

### Database

- [ ] **DATA-01**: The eight existing migrations use the Drizzle v1 folder layout with unchanged SQL, and Alchemy treats them as already applied
- [ ] **DATA-02**: The app runs on pinned Drizzle v1, and all Better Auth and database tests pass
- [ ] **DATA-03**: Row schemas are derived with `drizzle-orm/effect-schema`, and stored JSON columns are decoded when read
- [ ] **DATA-04**: Writes that span several statements use `db.batch()`
- [ ] **DATA-05**: The first journey is seeded by a migration; reads no longer check for it, and a deleted last journey stays deleted
- [ ] **DATA-06**: Inquiry and journey list queries use new database indexes

### API and Contracts

- [ ] **API-01**: `packages/contracts` defines browser-safe request, response and failure schemas as an Effect `HttpApi`
- [ ] **API-02**: A private `apps/api` Worker, with no public address, serves the public journey, site media and image routes through a service binding
- [ ] **API-03**: Public pages, the sitemap and social preview images get their data through `apps/api`, and still render with fallback content if it fails
- [ ] **API-04**: `pnpm dev` runs both Workers locally with the binding connected
- [ ] **API-05**: Inquiry, sign-in, session and all admin routes are served by `apps/api`
- [ ] **API-06**: Admins can sign in with Google, stay signed in and sign out exactly as before, and existing sessions survive the switch
- [ ] **API-07**: `apps/web` holds no database, storage, image, email or auth secret bindings, and the old router and handlers are gone
- [ ] **API-08**: An automated test fails when browser code calls a route that is missing from the contracts
- [ ] **API-09**: Uploads fail with a clear error when media storage is unavailable, instead of using temporary memory

### Public Write Protection

- [ ] **PROT-01**: Inquiry and sign-in requests above the limit are rejected through Workers rate-limit bindings
- [ ] **PROT-02**: Oversized request bodies are rejected on every public write endpoint
- [ ] **PROT-03**: Browser writes from another origin are rejected in `apps/api`
- [ ] **PROT-04**: Inquiries that fill the honeypot field or arrive faster than the minimum fill time are rejected
- [ ] **PROT-05**: Visitors see a clear message in their language for each kind of rejection

### Background Work

- [ ] **JOBS-01**: Submitting an inquiry returns without waiting for the notification email
- [ ] **JOBS-02**: Each inquiry has a unique job key in D1 that is checked before sending, so a repeated job does not send a second email
- [ ] **JOBS-03**: Email sending has a timeout and bounded retries with backoff, and a final failure is logged as an error

### Observability

- [ ] **OBS-01**: Both Workers set `observability` explicitly and write structured JSON logs with request context
- [ ] **OBS-02**: Service methods have named spans, and swallowed errors in auth, email and image code are logged with their cause
- [ ] **OBS-03**: Logs and spans contain no secrets or personal data, checked by a test
- [ ] **OBS-04**: One trace covers a request across both Workers when an OTLP endpoint is configured, and nothing is exported when it is not

### Admin

- [ ] **ADMN-01**: Admin pages read and write through a small Solid helper around `@tanstack/query-core` and the typed API client, with data kept in memory only
- [ ] **ADMN-02**: Admin lists refresh after a change without a page reload, and signing out clears cached data
- [ ] **ADMN-03**: Duplicating a journey keeps its cover image
- [ ] **ADMN-04**: Draft journeys no longer offer a public "View" link that leads to a 404 page
- [ ] **ADMN-05**: An admin who hits the sign-in limit is told to wait, in all three languages

### Public Site

- [ ] **SITE-01**: Scroll-reveal sections always become visible after navigating between pages
- [ ] **SITE-02**: Public pages do not load the admin stylesheet

### Strict Types

- [ ] **TYPE-01**: The standard's `lint/` rules are active at full strength for all code, including tests, with no local rule weakening them
- [ ] **TYPE-02**: No type assertions, non-null assertions or unsafe types remain, and external data is decoded with `effect/Schema`
- [ ] **TYPE-03**: Every `oxlint-disable` names one rule and gives a reason

## v2 Requirements

- **PREV-01**: Admins can preview a draft journey on the public page template
- **MEDA-01**: Admins see where an image is used and are warned before deleting it
- **PAGE-01**: Admin inquiry and media lists are paginated on the server
- **E2E-01**: Critical journeys are tested in a real browser

## Out of Scope

| Feature                                          | Reason                                                             |
| ------------------------------------------------ | ------------------------------------------------------------------ |
| Visual, brand or copy changes                    | This milestone is technical                                        |
| Other sign-in methods                            | Google sign-in with an allowlist stays                             |
| Cloudflare Turnstile                             | The standard's rate limit, honeypot and fill time come first       |
| Choosing a tracing provider                      | Export is supported but stays off until an endpoint is configured  |
| Splitting large admin components and stylesheets | Not required by the standard; only touched where the work needs it |

## Traceability

| Requirement | Phase   | Status   |
| ----------- | ------- | -------- |
| TEST-01     | Phase 1 | Complete |
| TEST-02     | Phase 1 | Complete |
| TEST-03     | Phase 1 | Complete |
| TEST-04     | Phase 1 | Complete |
| DATA-01     | Phase 2 | Pending  |
| DATA-02     | Phase 2 | Pending  |
| DATA-03     | Phase 2 | Pending  |
| DATA-04     | Phase 2 | Pending  |
| DATA-05     | Phase 2 | Pending  |
| DATA-06     | Phase 2 | Pending  |
| API-01      | Phase 3 | Pending  |
| API-02      | Phase 3 | Pending  |
| API-03      | Phase 3 | Pending  |
| API-04      | Phase 3 | Pending  |
| API-05      | Phase 4 | Pending  |
| API-06      | Phase 4 | Pending  |
| API-07      | Phase 4 | Pending  |
| API-08      | Phase 4 | Pending  |
| API-09      | Phase 4 | Pending  |
| PROT-01     | Phase 5 | Pending  |
| PROT-02     | Phase 5 | Pending  |
| PROT-03     | Phase 5 | Pending  |
| PROT-04     | Phase 5 | Pending  |
| PROT-05     | Phase 5 | Pending  |
| JOBS-01     | Phase 5 | Pending  |
| JOBS-02     | Phase 5 | Pending  |
| JOBS-03     | Phase 5 | Pending  |
| OBS-01      | Phase 6 | Pending  |
| OBS-02      | Phase 6 | Pending  |
| OBS-03      | Phase 6 | Pending  |
| OBS-04      | Phase 6 | Pending  |
| ADMN-01     | Phase 7 | Pending  |
| ADMN-02     | Phase 7 | Pending  |
| ADMN-03     | Phase 7 | Pending  |
| ADMN-04     | Phase 7 | Pending  |
| ADMN-05     | Phase 7 | Pending  |
| SITE-01     | Phase 7 | Pending  |
| SITE-02     | Phase 7 | Pending  |
| TYPE-01     | Phase 8 | Pending  |
| TYPE-02     | Phase 8 | Pending  |
| TYPE-03     | Phase 8 | Pending  |

**Coverage:**

- v1 requirements: 41 total
- Mapped to phases: 41
- Unmapped: 0

---

_Requirements defined: 2026-12-25_
