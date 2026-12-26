---
phase: 01-fast-test-baseline
verified: 2026-12-26T07:02:55Z
status: passed
score: 22/22 must-haves verified
covered_files:
  - ".github/workflows/ci.yml"
  - ".github/workflows/deploy.yml"
  - ".planning/phases/01-fast-test-baseline/01-01-PLAN.md"
  - ".planning/phases/01-fast-test-baseline/01-01-SUMMARY.md"
  - ".planning/phases/01-fast-test-baseline/01-02-PLAN.md"
  - ".planning/phases/01-fast-test-baseline/01-02-SUMMARY.md"
  - ".planning/phases/01-fast-test-baseline/01-03-PLAN.md"
  - ".planning/phases/01-fast-test-baseline/01-03-SUMMARY.md"
  - ".planning/phases/01-fast-test-baseline/01-04-PLAN.md"
  - ".planning/phases/01-fast-test-baseline/01-04-SUMMARY.md"
  - ".planning/phases/01-fast-test-baseline/01-05-PLAN.md"
  - ".planning/phases/01-fast-test-baseline/01-05-SUMMARY.md"
  - ".planning/phases/01-fast-test-baseline/01-06-PLAN.md"
  - ".planning/phases/01-fast-test-baseline/01-06-SUMMARY.md"
  - ".planning/phases/01-fast-test-baseline/01-TIMINGS.md"
  - ".planning/phases/01-fast-test-baseline/01-TRIM.md"
  - "AGENTS.md"
  - "README.md"
  - "apps/web/package.json"
  - "apps/web/src/App.hydration.integration.test.tsx"
  - "apps/web/src/components/FaqAccordion.integration.test.tsx"
  - "apps/web/src/components/IberiaRouteMap.integration.test.tsx"
  - "apps/web/src/components/InquiryForm.integration.test.tsx"
  - "apps/web/src/components/JourneyCard.integration.test.tsx"
  - "apps/web/src/components/JourneyDetail.integration.test.tsx"
  - "apps/web/src/components/RouteMap.integration.test.tsx"
  - "apps/web/src/components/SiteHeader.integration.test.tsx"
  - "apps/web/src/components/admin/AdminShell.integration.test.tsx"
  - "apps/web/src/components/admin/ImageUploadField.integration.test.tsx"
  - "apps/web/src/components/admin/InquiryList.integration.test.tsx"
  - "apps/web/src/components/admin/JourneyEditor.integration.test.tsx"
  - "apps/web/src/components/admin/MediaManager.integration.test.tsx"
  - "apps/web/src/components/admin/RouteMapBuilder.integration.test.tsx"
  - "apps/web/src/components/admin/admin-test-fixtures.ts"
  - "apps/web/src/content/journeys/journeys.test.ts"
  - "apps/web/src/db/across-iberia-migration.integration.test.ts"
  - "apps/web/src/db/google-migration.integration.test.ts"
  - "apps/web/src/dom-test-setup.ts"
  - "apps/web/src/head-test-utils.ts"
  - "apps/web/src/i18n/i18n.integration.test.tsx"
  - "apps/web/src/i18n/i18n.test.ts"
  - "apps/web/src/lib/journeysStore.integration.test.tsx"
  - "apps/web/src/lib/journeysStore.ts"
  - "apps/web/src/lib/siteMediaStore.integration.test.tsx"
  - "apps/web/src/lib/siteMediaStore.ts"
  - "apps/web/src/middleware.integration.test.ts"
  - "apps/web/src/pages/AboutPage.integration.test.tsx"
  - "apps/web/src/pages/ExperiencesPage.integration.test.tsx"
  - "apps/web/src/pages/HomePage.integration.test.tsx"
  - "apps/web/src/pages/InquirePage.integration.test.tsx"
  - "apps/web/src/pages/NotFoundPage.integration.test.tsx"
  - "apps/web/src/pages/PrivacyPage.integration.test.tsx"
  - "apps/web/src/pages/a11y.integration.test.tsx"
  - "apps/web/src/pages/admin/AdminDashboardPage.integration.test.tsx"
  - "apps/web/src/pages/admin/AdminLoginPage.integration.test.tsx"
  - "apps/web/src/pages/journeys/JourneyDetailPage.integration.test.tsx"
  - "apps/web/src/pages/journeys/JourneysPage.integration.test.tsx"
  - "apps/web/src/router.integration.test.tsx"
  - "apps/web/src/server/api/routes/admin/admin-api.integration.test.ts"
  - "apps/web/src/server/api/sitemap.integration.test.ts"
  - "apps/web/src/server/auth.integration.test.ts"
  - "apps/web/src/server/env.test.ts"
  - "apps/web/src/server/inquiries.integration.test.ts"
  - "apps/web/src/server/inquiries.test.ts"
  - "apps/web/src/server/journeys.integration.test.ts"
  - "apps/web/src/server/journeys.test.ts"
  - "apps/web/src/server/media.integration.test.ts"
  - "apps/web/src/server/media.test.ts"
  - "apps/web/src/server/preview.integration.test.ts"
  - "apps/web/src/server/preview.test.ts"
  - "apps/web/src/server/siteMedia.integration.test.ts"
  - "apps/web/src/server/siteMedia.test.ts"
  - "apps/web/vitest.config.ts"
  - "package.json"
covered_digest: "v4:sha256:ec9e7a162943537461cafa9f0c1a4fa1c8feeefdcbcde853de4c8ca63c07a07f"
behavior_unverified: 0
overrides_applied: 0
re_verification:
  previous_status: gaps_found
  previous_score: 21/22
  gaps_closed:
    - "`README.md` and `AGENTS.md` explain both commands, the naming rule and which command to use while developing, without durations (closed by `f20305b`)"
  gaps_remaining: []
  regressions: []
human_verification:
  - test: "Read 01-TRIM.md and compare each of the three removed assertions with the test named as its cover (01-05 human-check, also covers the 01-05 prohibition on removing checks without a named cover)"
    expected: "Three entries. Each named test makes the same check in the same language, and no removed check concerns access control, unsafe URLs or upload limits"
    why_human: "Whether two assertions protect the same behavior is a judgment. Only AI agents have compared them so far"
  - test: "Confirm the prohibition from 01-03 and 01-04: no failing regression check was weakened, skipped or deleted to make the split pass"
    expected: "Agreement with the verifier verdict (holds): test bodies match the baseline apart from the three trims, one split it.each table and one lint comment; no skip, only, todo or fails markers"
    why_human: "Judgment-tier prohibition; interactive mode needs explicit human resolution. Flag: unverified-prohibition, human review recommended"
  - test: "Confirm the prohibition from 01-06: 87.68 s is not presented as measured under the same conditions, and no slower run was left out of 01-TIMINGS.md"
    expected: "Agreement with the verifier verdict (holds): 87.68 s is labelled as an earlier reference under different load, and the slow round 1 is listed. The run logs were deleted, so completeness of the run list rests on the record itself"
    why_human: "Judgment-tier prohibition; interactive mode needs explicit human resolution. Flag: unverified-prohibition, human review recommended"
---

# Phase 1: Fast Test Baseline Verification Report

**Phase Goal:** Developers get quick, meaningful test feedback before the larger refactors start
**Verified:** 2026-12-26T07:02:55Z
**Status:** human_needed
**Re-verification:** Yes, after gap closure (`f20305b`)

The phase goal is achieved in the codebase, all three ROADMAP success criteria hold, and all 22 must-haves are verified. The one gap from the first verification is closed. The status is `human_needed` because three judgment items wait for a person.

`f20305b` changes only `README.md` and `AGENTS.md`, and it is the only commit since the first verification (at `5d50b00`). Truth 22 was checked again in full. The other truths got a regression check: `pnpm check`, artifact and key-link checks and the stale-name scan. Test counts by group, timings, shuffled runs, break-it checks and body comparisons are carried over from the first verification, since no code, test or configuration file changed.

## Goal Achievement

### Observable Truths

| #   | Truth                                                                                                                          | Status   | Evidence                                                                                                                                                                                                     |
| --- | ------------------------------------------------------------------------------------------------------------------------------ | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | SC1: `pnpm test:unit` passes in Node and is documented in `README.md` and `AGENTS.md`                                          | VERIFIED | 11 files, 109 tests, exit 0; rows for the command in both files                                                                                                                                              |
| 2   | SC2: `pnpm test` and CI still run every suite, and no unique regression check was lost                                         | VERIFIED | `pnpm check`: 51 files, 253 tests. `ci.yml` and `deploy.yml` run `pnpm check`, which runs `vitest run` without `--project`. All 251 baseline names are present; 2 added. See "Regression check preservation" |
| 3   | SC3: recorded timings compare against the 87.68 s baseline (22.04 s jsdom setup)                                               | VERIFIED | `01-TIMINGS.md` records 87.68 s and 22.04 s, and compares old and new in alternating runs. It states that 87.68 s is not part of the comparison (see note below)                                             |
| 4   | The unit group creates no jsdom environment, the integration group passes, `pnpm test` runs all in one Vitest process          | VERIFIED | Unit duration breakdown has no environment time; integration 40 files, 144 tests                                                                                                                             |
| 5   | The file name decides the project; tests that send a Request through a handler are integration tests (D-02, D-03)              | VERIFIED | `vitest list`: 11 unit, 11 integration-node, 29 integration-dom, 51 files, 0 misplaced. No unit file imports a route handler                                                                                 |
| 6   | A unit test that touches `document` fails; no lint rule was added (D-04)                                                       | VERIFIED | Probe in a scratch copy: `ReferenceError: document is not defined`; `.oxlintrc.json` unchanged                                                                                                               |
| 7   | Pure rules of the six mixed files are unit tests; database, route and rendered checks stay integration tests (D-01)            | VERIFIED | Six plain test files read; no database, jsdom or handler use                                                                                                                                                 |
| 8   | The former `HomePage` tests sit in 20 files next to their code, unchanged, in all three languages (D-05, D-08, D-09)           | VERIFIED | 20 files, 47 tests (45 moved, 2 added by `f25f1d2`); body comparison                                                                                                                                         |
| 9   | The 19 admin tests sit in seven files with shared fixtures, moved unchanged (D-07)                                             | VERIFIED | 7 files, 19 tests; `admin-test-fixtures.ts` imported                                                                                                                                                         |
| 10  | The trim is a later, separate commit that removed exactly three checks, each listed with its cover (D-06, D-09)                | VERIFIED | `e863818`; only three `expect(` lines lost against the baseline. Equivalence is also a human item                                                                                                            |
| 11  | jsdom files share one environment with a shared reset, and one file can be run by name (D-08)                                  | VERIFIED | `isolate: false`, `dom-test-setup.ts`; single-file run of the About page passes                                                                                                                              |
| 12  | The suite passes in any file order                                                                                             | VERIFIED | Seeds 11, 22, 33 with 1 and 3 workers: 253 passed, six times                                                                                                                                                 |
| 13  | All 251 original names and results are still there, equal names counted                                                        | VERIFIED | Own name multiset comparison: 251 before, 253 after, differences are the 2 new regression tests                                                                                                              |
| 14  | Neither group can be silently empty                                                                                            | VERIFIED | Counts above; `passWithNoTests` removed, a filter that matches nothing exits 1                                                                                                                               |
| 15  | Baseline recorded before the first source change (D-11)                                                                        | VERIFIED | `67a0b44` precedes `963abe5`; three rows with raw reporter lines                                                                                                                                             |
| 16  | Old and new measured alternating, at least three each, with elapsed, processor, setup and test time (TEST-03)                  | VERIFIED | Nine rows; medians recomputed from the raw lines                                                                                                                                                             |
| 17  | Unit group at most a third of the full suite's processor time; full suite not slower (D-10)                                    | VERIFIED | Re-measured at HEAD: 36.59 s before, 14.05 s after, 3.11 s unit (22%)                                                                                                                                        |
| 18  | Timing table only in the phase folder; CI has no test time limit (D-12, D-13)                                                  | VERIFIED | No table elsewhere; workflows unchanged                                                                                                                                                                      |
| 19  | Codebase notes name only existing test files; nothing temporary is left                                                        | VERIFIED | Stale-name scan empty; one worktree; no `~/.cache/albatross*`                                                                                                                                                |
| 20  | Every commit passes `pnpm format:check`                                                                                        | VERIFIED | `oxfmt --check` on each of the 19 commits from `8e267fb` to `5d50b00`: all exit 0; `pnpm format:check` passes on `f20305b`                                                                                   |
| 21  | The docs say Node is the only automatic guard, review checks database and network use, and Request tests are integration tests | VERIFIED | `AGENTS.md`, Testing Rules                                                                                                                                                                                   |
| 22  | `README.md` and `AGENTS.md` explain both commands, the naming rule and the everyday command, without durations                 | VERIFIED | `README.md` now states the naming rule below the scripts table and matches the Vitest include patterns; both files list both commands and the everyday use; no durations                                     |

**Score:** 22/22 truths verified (0 present, behavior-unverified)

### Note on truth 3

The ROADMAP wording says the timings compare against 87.68 s. In the discussion log the user chose "Re-measure both here" over "Compare with 87.68 s", and D-11 keeps 87.68 s as a reference. The record follows that decision and still shows the figure next to the new ones. I accept this as meeting the criterion. Updating the ROADMAP sentence would remove the mismatch.

### Regression check preservation

- Name comparison between `8e267fb` (251) and HEAD (253): nothing lost.
- Line comparison of all test-side files: the only assertions with fewer occurrences are the three in `01-TRIM.md`. Other differences are cleanup lines now handled by `dom-test-setup.ts` and the Vitest config, and environment docblocks.
- Test body comparison: the only changed bodies are the three trimmed tests, the four-page `it.each` table split into four, and one added lint comment in the `RouteMap` test.
- Breaking the code in a scratch copy made tests fail: ignoring `initialJourney` (1 failure), a wrong Media link (2), a dropped `x-default` alternate (3), inquiry validation that accepts anything (3 unit failures).
- With `initialJourney` ignored, only the `bespoke` test failed, which confirms what `01-TRIM.md` says about the removed across-iberia assertion.

### Production behavior of the `f25f1d2` store change

Unchanged. `generation` is incremented only in `resetJourneysCacheForTests` and `resetSiteMediaStoreForTests`, and their only non-test caller is `dom-test-setup.ts`. In production `generation` stays 0, so `started === generation` always holds and both new conditions take the old path. With the two store files reverted, both new regression tests fail; with the fix they pass.

### Advisory (New Scope, Unevidenced)

None.

### Required Artifacts and Key Links

`verify.artifacts` passed 18 of 18 and `verify.key-links` 11 of 11 across the six plans. The central ones:

| Artifact or link                               | Status   | Details                                                  |
| ---------------------------------------------- | -------- | -------------------------------------------------------- |
| `apps/web/vitest.config.ts`                    | VERIFIED | Three projects, selected by the scripts with `--project` |
| Root and web `package.json` scripts            | VERIFIED | Root delegates with `pnpm --filter @albatross/web`       |
| `apps/web/src/dom-test-setup.ts`               | VERIFIED | `setupFiles` of `integration-dom`                        |
| `head-test-utils.ts`, `admin-test-fixtures.ts` | VERIFIED | Imported by the split files                              |
| CI to tests                                    | VERIFIED | `pnpm check` to `pnpm test` to all three projects        |

Data-flow trace: not applicable, no rendered data source changed.

### Behavioral Spot-Checks

| Behavior                        | Command                                       | Result                                                       | Status |
| ------------------------------- | --------------------------------------------- | ------------------------------------------------------------ | ------ |
| Full gate                       | `pnpm check`                                  | exit 0, 253 tests, 0 lint errors and warnings, 1 design info | PASS   |
| Unit group                      | `pnpm test:unit`                              | 11 files, 109 tests, 2.71 s                                  | PASS   |
| Integration group               | `pnpm test:integration`                       | 40 files, 144 tests, 12.35 s                                 | PASS   |
| Three alternating timing rounds | `/usr/bin/time vitest run --no-fsModuleCache` | Elapsed medians 42.75 s before, 15.88 s after, 3.19 s unit   | PASS   |

Probe execution: no probes declared or found for this phase.

### Requirements Coverage

| Requirement | Source Plans          | Status    | Evidence                                                                                                   |
| ----------- | --------------------- | --------- | ---------------------------------------------------------------------------------------------------------- |
| TEST-01     | 01-01, 01-02, 01-06   | SATISFIED | Truths 1, 4, 6, 7                                                                                          |
| TEST-02     | 01-01 to 01-04, 01-06 | SATISFIED | Truths 2, 5, 13                                                                                            |
| TEST-03     | 01-01, 01-06          | SATISFIED | Truths 15, 16. No unit command existed before, so its "before" value is the full suite, as the record says |
| TEST-04     | 01-03, 01-04, 01-05   | SATISFIED | Truths 8, 9, 10                                                                                            |

No orphaned requirements: `REQUIREMENTS.md` maps exactly TEST-01 to TEST-04 to Phase 1.

### Anti-Patterns Found

No `TBD`, `FIXME`, `XXX`, `TODO`, `HACK` or `PLACEHOLDER` marker in any changed file outside `.planning/`. The earlier warning about the unit-file reset rule in `AGENTS.md` is resolved: the rule now says to reset in the test file itself for unit files.

| File                             | Pattern                                                                   | Severity | Impact                                          |
| -------------------------------- | ------------------------------------------------------------------------- | -------- | ----------------------------------------------- |
| `apps/web/vitest.config.ts`      | `pnpm test` still passes if one of three include patterns matches nothing | Info     | Recorded in the review disposition (IN-02)      |
| `apps/web/src/dom-test-setup.ts` | Theme and router history state are not reset                              | Info     | Deferred (IN-01); no current test depends on it |
| `.planning/ROADMAP.md`           | Cross-cutting constraint still says 251 tests                             | Info     | 253 since `f25f1d2`                             |

### Human Verification Required

1. **Trim review.** Compare the three rows of `01-TRIM.md` with the tests named as cover. Expected: same check, same language, nothing about access control, unsafe URLs or upload limits. No person has reviewed these yet. My non-authoritative reading is that all three are covered.
2. **No weakened checks during the split (01-03, 01-04).** Verifier verdict: holds. Please confirm.
3. **Honest timing record (01-06).** Verifier verdict: holds. Please confirm.

### Not Yet Observable

Nothing has been pushed, so no CI run exists for these commits. The workflow files are unchanged and still run `pnpm check`, and the tests pass in a clean export of HEAD. Check the first CI run after the push.

### Gaps Summary

No gaps remain. The open items are the three human confirmations.

---

_Verified: 2026-12-26T07:02:55Z_
_Verifier: Claude (gsd-verifier)_

## Human Confirmation

Christoph Stach confirmed all three human verification items on 2026-12-26, so the status changed from `human_needed` to `passed`.
