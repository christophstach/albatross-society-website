---
phase: "01"
slug: "fast-test-baseline"
status: verified
# threats_open = count of OPEN threats at or above workflow.security_block_on severity (the blocking gate)
threats_open: 0
asvs_level: 1
created: "2026-12-26"
---

# Phase 1 — Security

> Per-phase security contract: threat register, accepted risks, and audit trail. The register was written with the plans.

---

## Trust Boundaries

| Boundary             | Description                                                          | Data Crossing                                        |
| -------------------- | -------------------------------------------------------------------- | ---------------------------------------------------- |
| Test suite to `main` | A green suite allows a push, and each push to `main` deploys staging | Code only; no application code changed in this phase |

---

## Threat Register

| Threat ID | Category               | Component                                             | Severity | Disposition | Evidence                                                                                                               | Status |
| --------- | ---------------------- | ----------------------------------------------------- | -------- | ----------- | ---------------------------------------------------------------------------------------------------------------------- | ------ |
| T-01-01   | Tampering              | Renames and project patterns                          | high     | mitigate    | Parity `before=251 after=251 differences=0` after every plan; groups run 109 and 142 tests                             | closed |
| T-01-02   | Elevation of privilege | `server/auth` and `admin-api` tests                   | high     | mitigate    | `integration-node` uses `vmThreads` in `apps/web/vitest.config.ts`; the only test file with `vi.mock` is in that group | closed |
| T-01-03   | Information disclosure | Baseline worktree and run logs                        | low      | accept      | The work folder is deleted, so the risk has ended                                                                      | closed |
| T-01-04   | Tampering              | `AdminLoginPage` tests                                | high     | mitigate    | Line check and parity in `01-04-SUMMARY.md`                                                                            | closed |
| T-01-05   | Tampering              | `siteMediaStore` unsafe image URL test                | high     | mitigate    | Present in `apps/web/src/lib/siteMediaStore.integration.test.tsx`                                                      | closed |
| T-01-06   | Spoofing               | Page title or language left by an earlier file        | medium   | mitigate    | `apps/web/src/dom-test-setup.ts` resets both before each test                                                          | closed |
| T-01-07   | Elevation of privilege | `AdminShell` 401, 403 and sign-out tests              | high     | mitigate    | Moved whole; the trim removed only a link address                                                                      | closed |
| T-01-08   | Tampering              | Trim commit                                           | high     | mitigate    | The diff of `e863818` removes only the three listed assertions; record in `01-TRIM.md`                                 | closed |
| T-01-09   | Spoofing               | State left behind by an earlier file                  | medium   | mitigate    | Six shuffled runs passed (`01-05-SUMMARY.md`)                                                                          | closed |
| T-01-10   | Repudiation            | Timing record                                         | medium   | mitigate    | `01-TIMINGS.md` lists all runs with their load                                                                         | closed |
| T-01-11   | Tampering              | Cleanup of the work folder                            | medium   | mitigate    | `git worktree list` shows only the main tree, and the folder is gone                                                   | closed |
| T-01-12   | Elevation of privilege | Later tests using `vi.mock` in the shared jsdom group | medium   | mitigate    | Rule in `AGENTS.md` and `.planning/codebase/TESTING.md`                                                                | closed |
| T-01-13   | Tampering              | Validation tests in the split server files            | high     | mitigate    | Line check and parity in `01-02-SUMMARY.md`                                                                            | closed |
| T-01-14   | Spoofing               | Data left in a shared store                           | medium   | mitigate    | `apps/web/src/dom-test-setup.ts` resets both stores before each test                                                   | closed |
| T-01-SC   | Tampering              | Package installs                                      | high     | mitigate    | `pnpm-lock.yaml` is unchanged since `8e267fb`                                                                          | closed |

---

## Accepted Risks Log

| Risk ID | Threat Ref | Rationale                                                                | Accepted By | Date       |
| ------- | ---------- | ------------------------------------------------------------------------ | ----------- | ---------- |
| R-01-01 | T-01-03    | The worktree held only committed files and existed only during the phase | Plan 01-01  | 2026-12-25 |

---

## Security Audit Trail

| Audit Date | Threats Total | Closed | Open | Run By                         |
| ---------- | ------------- | ------ | ---- | ------------------------------ |
| 2026-12-26 | 15            | 15     | 0    | GSD orchestrator (AI), level 1 |

---

## Sign-Off

- [x] All threats have a disposition (mitigate / accept / transfer)
- [x] Accepted risks documented in Accepted Risks Log
- [x] `threats_open: 0` confirmed
- [x] `status: verified` set in frontmatter

**Approval:** verified 2026-12-26
