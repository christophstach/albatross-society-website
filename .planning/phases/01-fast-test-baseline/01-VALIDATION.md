---
phase: "01"
slug: "fast-test-baseline"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: validated
nyquist_compliant: true
wave_0_complete: true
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
- **Before every planning metadata commit:** `pnpm exec oxfmt .planning && pnpm format:check`, because the GSD state, roadmap and requirement commands leave unformatted Markdown
- **Before `/gsd-verify-work`:** `pnpm check` green, name parity clean, timings recorded
- **Before the push:** `pnpm check` on the exact commit to be pushed, after the last metadata commit and with nothing uncommitted except the generated `.planning/state.json` (orchestrator)
- **Max feedback latency:** one full `pnpm test` run

---

## Per-Task Verification Map

Task IDs are phase, plan and task. The full commands, with their failure signals, are in the plans. Every task also runs `pnpm check` before its commit.

Commands that use `$HOME/.cache/albatross-phase01/` (parity, line check, measurements) work until 01-06-03 removes that folder. Afterwards, use the output quoted in the plan summaries.

| Task ID  | Plan | Wave | Requirement               | Threat Ref       | Secure Behavior                                                         | Test Type                        | Automated Command                                                                                       | File Exists | Status   |
| -------- | ---- | ---- | ------------------------- | ---------------- | ----------------------------------------------------------------------- | -------------------------------- | ------------------------------------------------------------------------------------------------------- | ----------- | -------- |
| 01-01-01 | 01   | 1    | TEST-01, TEST-02, TEST-03 | T-01-01, T-01-02 | No security test drops out; mocks of the admin check stay in their file | smoke, parity                    | `pnpm test:unit`, `pnpm test:integration`, `parity.cjs`                                                 | ✅          | ✅ green |
| 01-02-01 | 02   | 2    | TEST-01                   | T-01-13          | Validation rules keep every assertion                                   | line check, parity               | `moved-lines.sh` for five server files, `parity.cjs`                                                    | ✅          | ✅ green |
| 01-02-02 | 02   | 2    | TEST-01, TEST-02          | N/A              | N/A                                                                     | line check, smoke, parity        | `moved-lines.sh`, `pnpm test:unit` (109), `pnpm test:integration` (142), Node guard probe               | ✅          | ✅ green |
| 01-03-01 | 03   | 3    | TEST-04, TEST-02          | T-01-05, T-01-14 | The unsafe image URL check moves whole                                  | line check, parity               | `moved-lines.sh` for 12 files, `parity.cjs`                                                             | ✅          | ✅ green |
| 01-04-01 | 04   | 4    | TEST-04, TEST-02          | T-01-04, T-01-06 | The unsafe sign-in redirect check moves whole                           | line check, parity               | `moved-lines.sh` for 21 files, `test ! -e apps/web/src/pages/HomePage.test.tsx`                         | ✅          | ✅ green |
| 01-05-01 | 05   | 5    | TEST-04                   | T-01-07, T-01-09 | The 401, 403 and sign-out checks move whole                             | line check, shuffle, parity      | `moved-lines.sh` for eight files, six shuffled runs, `parity.cjs`                                       | ✅          | ✅ green |
| 01-05-02 | 05   | 5    | TEST-04                   | T-01-08          | No access, URL or upload check is trimmed                               | diff check, parity, human review | `trim-check.sh` (exactly three removals), `grep` for kept checks, `parity.cjs`                          | ✅          | ✅ green |
| 01-06-01 | 06   | 6    | TEST-01, TEST-02          | T-01-12          | Tests with `vi.mock` are sent to the isolated group                     | docs                             | `grep` for rules and commands, stale-name check over `AGENTS.md`, `README.md` and `.planning/codebase/` | ✅          | ✅ green |
| 01-06-02 | 06   | 6    | TEST-03                   | T-01-10          | N/A                                                                     | record                           | Median check over nine logs in `runs/`                                                                  | ✅          | ✅ green |
| 01-06-03 | 06   | 6    | TEST-02, TEST-03          | T-01-11          | Cleanup removes only the phase's own folder                             | smoke                            | `git worktree list`, both group commands, `pnpm check`                                                  | ✅          | ✅ green |

_Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky_

One-time checks: a temporary unit test that touches `document` fails (01-02-02), and three shuffled runs with different seeds pass at `--maxWorkers=1` and `--maxWorkers=3` (01-05-01).

---

## Wave 0 Requirements

Both are the first step of task 01-01-01:

- [x] Baseline commit SHA, test names (JSON reporter) and timings, captured before any source change
- [x] Phase-timing reporter, measuring script, name-parity script and line check (temporary files); the trim check follows in task 01-05-02

No framework install is needed.

---

## Manual-Only Verifications

| Behavior                                      | Requirement | Why Manual                                         | Test Instructions                                                                                         |
| --------------------------------------------- | ----------- | -------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| Each trimmed check is still covered elsewhere | TEST-04     | Equivalence of two assertions needs a human review | Task 01-05-02: compare each entry in `01-TRIM.md` with the test named as its remaining cover (D-06, D-09) |

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [x] Feedback latency is one full `pnpm test` run or less
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** validated 2026-12-26 by the GSD orchestrator (AI). The orchestrator compared the three trimmed checks with their remaining cover in the trim diff and found them equal. Christoph Stach confirmed them on 2026-12-26.

## Validation Audit 2026-12-26

| Metric     | Count |
| ---------- | ----- |
| Gaps found | 0     |
| Resolved   | 0     |
| Escalated  | 0     |
