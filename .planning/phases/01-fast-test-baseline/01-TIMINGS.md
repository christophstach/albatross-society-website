# Phase 1: Test Timings

## Baseline (before any source change)

- **Commit:** `8e267fb01998270864c53d2c83c51020ff9d0242`, measured in a detached worktree at that commit with `pnpm install --frozen-lockfile`
- **Date:** 2026-12-26
- **Machine:** one core (aarch64, Neoverse-N1), 5.8 GiB memory, shared with other processes
- **Versions:** Node 24.12.0, Vitest 5.1.2, pnpm 12.30.1
- **Suite:** 20 files, 251 tests, all passed in every run

Measured command, run from `apps/web` of the measured tree, with `$HOME/.cache/albatross-phase01/phase-reporter.mjs` as the second reporter and the transform cache off:

```bash
NO_COLOR=1 /usr/bin/time -f "elapsed=%e user=%U sys=%S" ./node_modules/.bin/vitest run \
  --no-fsModuleCache --reporter=default --reporter="$HOME/.cache/albatross-phase01/phase-reporter.mjs"
```

Times are in seconds. Load is `uptime` at the start of the run, for 1, 5 and 15 minutes. The runs were consecutive, so the load of `pre-2` and `pre-3` includes the run before. Processor time is user + sys. The phase columns are sums of Vitest's per-file diagnostics.

| Run     | Load             | Elapsed | Processor | Environment | Prepare | Setup | Import (`collect`) | Tests |
| ------- | ---------------- | ------- | --------- | ----------- | ------- | ----- | ------------------ | ----- |
| `pre-1` | 1.37, 0.68, 0.36 | 38.90   | 36.09     | 7.27        | 0.14    | 5.68  | 15.38              | 5.88  |
| `pre-2` | 2.33, 0.99, 0.47 | 38.20   | 36.28     | 7.16        | 0.14    | 5.42  | 14.92              | 5.90  |
| `pre-3` | 2.25, 1.15, 0.55 | 36.69   | 35.90     | 7.11        | 0.13    | 5.17  | 14.04              | 5.88  |

Raw reporter lines, in milliseconds:

```text
pre-1 PHASES_MS {"files":20,"environment":7265,"prepare":140,"setup":5681,"collect":15384,"tests":5882}
pre-2 PHASES_MS {"files":20,"environment":7160,"prepare":139,"setup":5421,"collect":14918,"tests":5897}
pre-3 PHASES_MS {"files":20,"environment":7109,"prepare":127,"setup":5174,"collect":14041,"tests":5878}
```

There was no unit command before this phase, so the "before" value for `pnpm test:unit` is the full suite above.

An earlier reference of 87.68 s elapsed (22.04 s jsdom environment) was taken under different load. It is kept for history and is not comparable with these runs.

## Before and after (alternating runs)

- **"After" commit:** `adfc4135ac4c973a2b6f41b36089a159e2ee4a30`, measured in the main working tree with no change under `apps/` or in `package.json`
- **"Before" commit:** `8e267fb01998270864c53d2c83c51020ff9d0242`, the baseline worktree
- **Date:** 2026-12-26
- **Conditions:** as for the baseline runs above: the same one-core machine, Node 24.12.0, Vitest 5.1.2, the same measured command, cold transforms (`--no-fsModuleCache`). The unit runs add `--project unit`.
- **Order:** three rounds of `before`, `after`, `after, unit`, one run after the other. All nine runs are listed, and every one passed: 251 tests in 20 files before, 251 tests in 51 files after, 109 tests in 11 files for the unit group.

Times are in seconds. Load is `uptime` at the start of the run, for 1, 5 and 15 minutes. Processor time is user + sys. The phase columns are sums of Vitest's per-file diagnostics. Each value in a `Median` row is the median of its own column.

| Round  | Version     | Load             | Elapsed | Processor | jsdom environment | Prepare | Setup | Import (`collect`) | Tests |
| ------ | ----------- | ---------------- | ------- | --------- | ----------------- | ------- | ----- | ------------------ | ----- |
| 1      | before      | 1.80, 2.11, 2.08 | 63.53   | 39.01     | 11.59             | 0.22    | 8.79  | 26.43              | 9.16  |
| 1      | after       | 2.45, 2.22, 2.12 | 34.01   | 16.10     | 2.68              | 0.75    | 1.48  | 15.15              | 9.47  |
| 1      | after, unit | 2.63, 2.30, 2.15 | 6.45    | 3.24      | 0.00              | 0.01    | 0.00  | 4.11               | 0.45  |
| 2      | before      | 2.82, 2.35, 2.17 | 40.78   | 37.19     | 7.86              | 0.14    | 5.93  | 15.01              | 6.26  |
| 2      | after       | 2.27, 2.27, 2.15 | 14.41   | 13.85     | 0.91              | 0.32    | 0.68  | 6.48               | 4.26  |
| 2      | after, unit | 2.07, 2.23, 2.14 | 3.13    | 3.05      | 0.00              | 0.01    | 0.00  | 1.94               | 0.21  |
| 3      | before      | 2.15, 2.24, 2.14 | 37.24   | 36.03     | 7.25              | 0.13    | 5.19  | 14.21              | 6.00  |
| 3      | after       | 1.81, 2.13, 2.11 | 14.58   | 13.93     | 0.86              | 0.39    | 0.66  | 6.64               | 4.26  |
| 3      | after, unit | 1.76, 2.11, 2.10 | 4.71    | 3.39      | 0.00              | 0.01    | 0.00  | 2.99               | 0.53  |
| Median | before      |                  | 40.78   | 37.19     | 7.86              | 0.14    | 5.93  | 15.01              | 6.26  |
| Median | after       |                  | 14.58   | 13.93     | 0.91              | 0.39    | 0.68  | 6.64               | 4.26  |
| Median | after, unit |                  | 4.71    | 3.24      | 0.00              | 0.01    | 0.00  | 2.99               | 0.45  |

No unit command existed before this phase, so the "before" value for `pnpm test:unit` is the full suite.

An earlier reference of 87.68 s elapsed, with 22.04 s of jsdom environment setup, was taken under different load. It is not part of this comparison.

Round 1 was slower than rounds 2 and 3 in every version. This project had no other test, build or dev server running, but the machine is shared, and a dev server and agent sessions of another project were running during the measurement. The round is kept.

### Speed goals (D-10)

Processor time is compared, because elapsed time on this one-core machine depends on load.

| Goal                                                       | Result                                         | Met |
| ---------------------------------------------------------- | ---------------------------------------------- | --- |
| Full suite median processor time is not higher than before | 13.93 s against 37.19 s before (37.5% of it)   | Yes |
| Unit group needs at most a third of the new full suite     | 3.24 s of 13.93 s (23.3%; the limit is 4.64 s) | Yes |

CI has no time limit for tests (D-13).

### Repeating the measurement

Create a detached worktree at `8e267fb01998270864c53d2c83c51020ff9d0242`, run `pnpm install --frozen-lockfile` in it, and run the measured command above in alternating rounds from `apps/web` of that tree and of the current one, with the reporter from "Phase reporter" in `01-RESEARCH.md`.

Raw reporter and timing lines:

```text
r1-before PHASES_MS {"files":20,"environment":11591,"prepare":223,"setup":8794,"collect":26426,"tests":9165}
r1-before elapsed=63.53 user=33.05 sys=5.96
r1-after PHASES_MS {"files":51,"environment":2683,"prepare":750,"setup":1476,"collect":15146,"tests":9467}
r1-after elapsed=34.01 user=14.01 sys=2.09
r1-unit PHASES_MS {"files":11,"environment":0,"prepare":13,"setup":0,"collect":4106,"tests":445}
r1-unit elapsed=6.45 user=2.78 sys=0.46
r2-before PHASES_MS {"files":20,"environment":7861,"prepare":143,"setup":5927,"collect":15010,"tests":6259}
r2-before elapsed=40.78 user=31.77 sys=5.42
r2-after PHASES_MS {"files":51,"environment":913,"prepare":321,"setup":680,"collect":6478,"tests":4260}
r2-after elapsed=14.41 user=12.19 sys=1.66
r2-unit PHASES_MS {"files":11,"environment":0,"prepare":10,"setup":0,"collect":1935,"tests":213}
r2-unit elapsed=3.13 user=2.55 sys=0.50
r3-before PHASES_MS {"files":20,"environment":7251,"prepare":130,"setup":5188,"collect":14212,"tests":6004}
r3-before elapsed=37.24 user=31.00 sys=5.03
r3-after PHASES_MS {"files":51,"environment":862,"prepare":385,"setup":662,"collect":6642,"tests":4263}
r3-after elapsed=14.58 user=12.34 sys=1.59
r3-unit PHASES_MS {"files":11,"environment":0,"prepare":7,"setup":0,"collect":2991,"tests":526}
r3-unit elapsed=4.71 user=2.75 sys=0.64
```
