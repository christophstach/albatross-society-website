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
