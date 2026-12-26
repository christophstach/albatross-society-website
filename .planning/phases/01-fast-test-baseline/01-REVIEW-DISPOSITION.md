---
phase: "01"
findings:
  - id: WR-01
    severity: warning
    disposition: fixed
  - id: WR-02
    severity: warning
    disposition: fixed
  - id: IN-01
    severity: info
    disposition: deferred
  - id: IN-02
    severity: info
    disposition: fixed
  - id: IN-03
    severity: info
    disposition: fixed
---

# Phase 1 — Review Disposition

| Finding | Severity | Disposition | Source                                                                                                                                                                  |
| ------- | -------- | ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| WR-01   | warning  | fixed       | `f25f1d2`: both stores ignore a response requested before the last reset. Two regression tests failed before the fix and pass after it, so the suite now has 253 tests. |
| WR-02   | warning  | fixed       | `f25f1d2`: the unit project restores mocks, env and globals, and `AGENTS.md` says that unit files share modules. Direct writes to the `env` mock are still not reset.   |
| IN-01   | info     | deferred    | No current test depends on theme or router history state. Add the reset with the first test that needs it.                                                              |
| IN-02   | info     | fixed       | `f25f1d2`: removed `passWithNoTests`. A command that matches no file now fails, but `pnpm test` still passes if only one of the three projects is empty.                |
| IN-03   | info     | fixed       | `f25f1d2`: reworded the comment.                                                                                                                                        |

Dispositions: `open`, `fixed`, `skipped`, `deferred`.
