# Roadmap: Albatross Society — Default Stack Alignment

## Overview

The work starts with fast tests, then upgrades the database layer in place. Server logic moves to a private API Worker in two live steps: public content first, then everything else. Protection, reliable email, observability and the admin improvements build on that API. Strict lint comes last, when the old code is gone. Every phase must leave `main` complete, because each push to `main` deploys staging.

## Phases

- [x] **Phase 1: Fast Test Baseline** - Developers get quick, meaningful test feedback before the larger refactors start (completed 2026-12-26)
- [ ] **Phase 2: Drizzle v1** - The database layer runs on Drizzle v1 without re-running or losing any migration
- [ ] **Phase 3: Private API for Public Content** - Public content is served by a private API Worker through shared contracts
- [ ] **Phase 4: Complete the API Split** - All server logic and secrets live in `apps/api`, and `apps/web` only renders and forwards
- [ ] **Phase 5: Protected Inquiries and Reliable Email** - Visitors can submit inquiries quickly, abuse is rejected, and each inquiry sends one notification
- [ ] **Phase 6: Observability** - A production problem can be followed from request to cause across both Workers
- [ ] **Phase 7: Admin Data and Bug Fixes** - Admins work with current data, and the known bugs on admin and public pages are gone
- [ ] **Phase 8: Full-Strength Type Safety** - The standard's strict rules guard the whole repository permanently

## Phase Details

### Phase 1: Fast Test Baseline

**Goal**: Developers get quick, meaningful test feedback before the larger refactors start
**Depends on**: Nothing (first phase)
**Requirements**: TEST-01, TEST-02, TEST-03, TEST-04
**Success Criteria** (what must be TRUE):

1. `pnpm test:unit` passes in Node and is documented in `README.md` and `AGENTS.md`
2. `pnpm test` and CI still run every suite, and no unique regression check was lost
3. Recorded timings compare against the 87.68 s baseline (22.04 s of it jsdom setup)

**Plans**: 6/6 plans complete

Plans:
**Wave 1**

- [x] 01-01-PLAN.md — Record the baseline and add the unit and integration commands

**Wave 2** _(blocked on Wave 1 completion)_

- [x] 01-02-PLAN.md — Separate pure rules from database, route and rendering checks in the mixed files

**Wave 3** _(blocked on Wave 2 completion)_

- [x] 01-03-PLAN.md — Move the component, store, router and sitemap tests out of the `HomePage` file

**Wave 4** _(blocked on Wave 3 completion)_

- [x] 01-04-PLAN.md — Move the page tests into one file per page

**Wave 5** _(blocked on Wave 4 completion)_

- [x] 01-05-PLAN.md — Split the admin tests, then trim and record repeated checks

**Wave 6** _(blocked on Wave 5 completion)_

- [x] 01-06-PLAN.md — Document the test groups, record before and after timings, clean up

**Cross-cutting constraints:** <!-- gsd:generated -->

- Every commit, including the metadata commit after the last task, passes `pnpm format:check`
- `pnpm test` still runs 251 tests with the same names and results, counting equal names separately

### Phase 2: Drizzle v1

**Goal**: The database layer runs on Drizzle v1 without re-running or losing any migration
**Depends on**: Phase 1
**Requirements**: DATA-01, DATA-02, DATA-03, DATA-04, DATA-05, DATA-06
**Success Criteria** (what must be TRUE):

1. Applying the converted folders to a database with the old history re-runs nothing, and `pnpm db:generate` reports no changes
2. Staging and production bookkeeping is confirmed to have a hash for every migration before the first remote deploy
3. Sign-in, journeys, inquiries and media work as before
4. Deleting the last journey leaves the list empty

**Plans**: TBD

### Phase 3: Private API for Public Content

**Goal**: Public content is served by a private API Worker through shared contracts
**Depends on**: Phase 2
**Requirements**: API-01, API-02, API-03, API-04
**Success Criteria** (what must be TRUE):

1. Public pages, images, the sitemap and social previews look and behave as before
2. `apps/api` has no public address and answers only through the service binding
3. Public pages still render when the API fails
4. `pnpm infra:plan` shows no replacement or deletion of the database, bucket or auth secret

**Plans**: TBD

### Phase 4: Complete the API Split

**Goal**: All server logic and secrets live in `apps/api`, and `apps/web` only renders and forwards
**Depends on**: Phase 3
**Requirements**: API-05, API-06, API-07, API-08, API-09
**Success Criteria** (what must be TRUE):

1. An admin with an existing session stays signed in, and new Google sign-ins work
2. All admin tasks and inquiry submission work through `apps/api`
3. The `apps/web` environment contains no data bindings or secrets
4. The contract test fails when an undeclared browser route is added

**Plans**: TBD

### Phase 5: Protected Inquiries and Reliable Email

**Goal**: Visitors can submit inquiries quickly, abuse is rejected, and each inquiry sends one notification
**Depends on**: Phase 4
**Requirements**: PROT-01, PROT-02, PROT-03, PROT-04, PROT-05, JOBS-01, JOBS-02, JOBS-03
**Success Criteria** (what must be TRUE):

1. A normal inquiry succeeds without waiting for the email
2. Excess, oversized, cross-origin and bot-like requests each get a typed failure and a localized message
3. Running the same notification job twice sends one email
4. A failing email service is retried a limited number of times and then logged as an error

**Plans**: TBD
**UI hint**: yes

### Phase 6: Observability

**Goal**: A production problem can be followed from request to cause across both Workers
**Depends on**: Phase 5
**Requirements**: OBS-01, OBS-02, OBS-03, OBS-04
**Success Criteria** (what must be TRUE):

1. A failed request can be found in Workers Logs with its operation name and cause
2. With a test collector configured, one trace shows both Workers
3. With no collector configured, local development and deploys work and export nothing
4. The test for secrets and personal data in logs passes

**Plans**: TBD

### Phase 7: Admin Data and Bug Fixes

**Goal**: Admins work with current data, and the known bugs on admin and public pages are gone
**Depends on**: Phase 4
**Requirements**: ADMN-01, ADMN-02, ADMN-03, ADMN-04, ADMN-05, SITE-01, SITE-02
**Success Criteria** (what must be TRUE):

1. Saving, duplicating or deleting updates every admin list without a reload
2. A duplicated journey keeps its cover image, and drafts have no broken public link
3. Too many sign-in attempts shows a wait message in all three languages
4. Reveal sections appear after every in-app navigation, and public pages load no admin CSS

**Plans**: TBD
**UI hint**: yes

### Phase 8: Full-Strength Type Safety

**Goal**: The standard's strict rules guard the whole repository permanently
**Depends on**: Phases 6 and 7
**Requirements**: TYPE-01, TYPE-02, TYPE-03
**Success Criteria** (what must be TRUE):

1. `pnpm check` passes with the unmodified `lint/` folder and no weakening overrides
2. The strict-lint findings are down from 138 in app code to zero, and test files are clean too
3. A new audit against the default stack reports no drift

**Plans**: TBD

## Progress

| Phase                                     | Plans Complete | Status      | Completed  |
| ----------------------------------------- | -------------- | ----------- | ---------- |
| 1. Fast Test Baseline                     | 6/6            | Complete    | 2026-12-26 |
| 2. Drizzle v1                             | 0/TBD          | Not started | -          |
| 3. Private API for Public Content         | 0/TBD          | Not started | -          |
| 4. Complete the API Split                 | 0/TBD          | Not started | -          |
| 5. Protected Inquiries and Reliable Email | 0/TBD          | Not started | -          |
| 6. Observability                          | 0/TBD          | Not started | -          |
| 7. Admin Data and Bug Fixes               | 0/TBD          | Not started | -          |
| 8. Full-Strength Type Safety              | 0/TBD          | Not started | -          |
