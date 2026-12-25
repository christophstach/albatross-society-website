---
phase: "01"
slug: "fast-test-baseline"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: draft
nyquist_compliant: false
wave_0_complete: false
created: "2026-12-25"
---

# Phase 1 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution. Source: `01-RESEARCH.md`, "Validation Architecture".

---

## Test Infrastructure

| Property               | Value                                                                                 |
| ---------------------- | ------------------------------------------------------------------------------------- |
| **Framework**          | Vitest 5.1.2                                                                          |
| **Config file**        | `apps/web/vitest.config.ts`                                                           |
| **Quick run command**  | `pnpm test:unit` (new in this phase; `pnpm test` until it exists)                     |
| **Full suite command** | `pnpm test`; the full gate is `pnpm check`                                            |
| **Estimated runtime**  | Processor time from research: about 3 s for unit tests, about 14 s for the full suite |

---

## Sampling Rate

- **After every task commit:** Run `pnpm test`, `pnpm lint` and `pnpm typecheck`
- **After every plan wave:** Run `pnpm check`
- **Before `/gsd-verify-work`:** `pnpm check` green, name parity clean, timings recorded
- **Max feedback latency:** one full `pnpm test` run

---

## Per-Task Verification Map

The planner replaces the task, plan and wave placeholders with real IDs.

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command                                                    | File Exists | Status     |
| ------- | ---- | ---- | ----------- | ---------- | --------------- | --------- | -------------------------------------------------------------------- | ----------- | ---------- |
| TBD     | TBD  | TBD  | TEST-01     | —          | N/A             | smoke     | `pnpm test:unit` (Node, no jsdom setup time)                         | ❌ W0       | ⬜ pending |
| TBD     | TBD  | TBD  | TEST-02     | —          | N/A             | smoke     | `pnpm test:integration` and `pnpm test`                              | ❌ W0       | ⬜ pending |
| TBD     | TBD  | TBD  | TEST-03     | —          | N/A             | record    | Measurement protocol in `01-RESEARCH.md`                             | ❌ W0       | ⬜ pending |
| TBD     | TBD  | TBD  | TEST-04     | —          | N/A             | parity    | Name-parity script; `test ! -e apps/web/src/pages/HomePage.test.tsx` | ❌ W0       | ⬜ pending |

_Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky_

One-time checks: a temporary unit test that touches `document` fails, and three shuffled runs with different seeds pass at `--maxWorkers=1` and `--maxWorkers=3`.

---

## Wave 0 Requirements

- [ ] Baseline commit SHA, test names (JSON reporter) and timings, captured before any source change
- [ ] Phase-timing reporter and name-parity script (temporary files)

No framework install is needed.

---

## Manual-Only Verifications

| Behavior                                      | Requirement | Why Manual                                         | Test Instructions                                                                                    |
| --------------------------------------------- | ----------- | -------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Each trimmed check is still covered elsewhere | TEST-04     | Equivalence of two assertions needs a human review | Compare each entry in the recorded trim list with the test named as its remaining cover (D-06, D-09) |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency is one full `pnpm test` run or less
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
