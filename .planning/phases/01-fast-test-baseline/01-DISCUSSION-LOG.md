# Phase 1: Fast Test Baseline - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-12-25
**Phase:** 1-Fast Test Baseline
**Areas discussed:** Unit test boundary, Splitting large tests, Speed goals and timings

---

## Unit test boundary

### Files that mix validation rules, mocked database calls and route checks

| Option              | Description                                                             | Selected |
| ------------------- | ----------------------------------------------------------------------- | -------- |
| Split mixed files   | Rules move to unit files; database and route checks stay in integration | ✓        |
| Keep files whole    | Any file touching a database mock or route counts as integration        |          |
| Count mocks as unit | Everything in Node without a real database counts as unit               |          |

### Recognizing a unit or integration test

| Option                 | Description                                              | Selected |
| ---------------------- | -------------------------------------------------------- | -------- |
| Mark integration files | `*.integration.test.ts(x)`; plain `*.test.ts` means unit | ✓        |
| Mark unit files        | `*.unit.test.ts`; everything else is integration         |          |
| List in the config     | File names stay; the Vitest config lists each group      |          |

### In-process request handling tests (middleware, preview)

| Option      | Description                                          | Selected |
| ----------- | ---------------------------------------------------- | -------- |
| Integration | Anything handling a Request and returning a Response | ✓        |
| Unit        | In-process and quick, so part of the fast command    |          |

### Keeping slow dependencies out of unit tests

| Option                 | Description                                              | Selected |
| ---------------------- | -------------------------------------------------------- | -------- |
| Node environment only  | DOM use fails on its own; the rest is covered by review  | ✓        |
| Add an automatic check | A lint rule or test blocks certain imports in unit files |          |

---

## Splitting large tests

### How to split `HomePage.test.tsx`

| Option                   | Description                                                | Selected |
| ------------------------ | ---------------------------------------------------------- | -------- |
| Move, then trim overlaps | Move unchanged, then trim in a separate commit with a list | ✓        |
| Only move                | Every test keeps its exact content                         |          |
| Rewrite while moving     | Restructure freely during the split                        |          |

### Splitting `admin.test.tsx`

| Option           | Description                                     | Selected |
| ---------------- | ----------------------------------------------- | -------- |
| Leave it for now | Rename only; split in Phase 7                   |          |
| Split it now     | Each admin component gets its own test file now | ✓        |

**Notes:** The user chose this over the recommended option, knowing it goes beyond TEST-04.

### How fine the split should be

| Option                 | Description                                               | Selected |
| ---------------------- | --------------------------------------------------------- | -------- |
| One file per component | Tests next to their code; planning offsets the setup cost | ✓        |
| Group related parts    | Fewer files and less setup, but less local                |          |

### Repeated checks in three languages

| Option                       | Description                                         | Selected |
| ---------------------------- | --------------------------------------------------- | -------- |
| Keep all three languages     | Only trim checks already made for the same language | ✓        |
| Reduce to one where possible | Rely on unit tests for translations and link rules  |          |

---

## Speed goals and timings

### Speed target

| Option                    | Description                                                  | Selected |
| ------------------------- | ------------------------------------------------------------ | -------- |
| Relative goals            | Unit is a small fraction; the full suite does not get slower | ✓        |
| Fixed time for unit tests | For example, under 10 seconds on an idle machine             |          |
| No target, only record    | Meets the requirement as written                             |          |

### Measuring before and after

| Option               | Description                                               | Selected |
| -------------------- | --------------------------------------------------------- | -------- |
| Re-measure both here | Same machine and conditions, several runs of each version | ✓        |
| Compare with 87.68 s | Only measure the new version                              |          |
| Use CI timings       | Compare GitHub Actions runs                               |          |

### Where timings are recorded

| Option             | Description                                      | Selected |
| ------------------ | ------------------------------------------------ | -------- |
| Planning docs only | Table in the Phase 1 folder                      | ✓        |
| Also in README.md  | Short table with typical durations in the README |          |

### Noticing later slowdowns

| Option                | Description                                  | Selected |
| --------------------- | -------------------------------------------- | -------- |
| Visible, not blocking | Vitest prints durations in CI; nothing fails | ✓        |
| Fail CI over a limit  | CI fails when the suite exceeds a set time   |          |

---

## Claude's Discretion

The everyday test workflow was offered but not selected: order inside `pnpm check`, a watch command, recommended commands, shared helper location, and how Vitest is configured.

## Deferred Ideas

None
