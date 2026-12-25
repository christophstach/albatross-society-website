# Pitfalls Research

**Researched:** 2026-12-25

## 1. Drizzle v1 migration layout breaks deploys (reproduced)

The repository has eight flat `.sql` migrations and no Drizzle snapshot. With `drizzle-kit@1.0.0-rc.6`, `generate` ignored the flat files and produced a baseline that re-creates every table.

Alchemy's layout detection is all-or-nothing: one `<14 digits>_<name>/migration.sql` folder makes it ignore flat files. Running its real migration engine against SQLite with that mixed directory failed with `RewrittenMigrationHistoryError`.

**Safe path (reproduced as working):** in a single commit, before any new migration, move each file byte-for-byte to `<timestamp>_<name>/migration.sql`, keeping order, and put the generated baseline `snapshot.json` in the last folder. Do not keep the baseline SQL. Alchemy then carried over all eight rows by content hash and re-ran nothing, and `drizzle-kit generate` reported no changes.

**Still to check:** the test used fresh bookkeeping where every row had a hash. A row without a hash cannot be carried over. Before the first remote deploy, confirm that staging and production `drizzle_migrations` rows all have hashes. Tests that read the flat paths need updating too.

## 2. Losing data or sessions through Alchemy ID changes

Changing the logical ID of `Database`, `MediaBucket` or `BetterAuthSecret` creates replacements. Keep IDs, and require `pnpm infra:plan` to show no replacement or deletion.

## 3. Every push to `main` deploys staging

`deploy.yml` deploys staging on push unless `DEPLOY_PAUSED` is `true`. Half-finished splits must stay off `main`.

## 4. Strict lint is a real workload, but smaller than estimated

Measured with the full rules: 138 findings in 24 non-test files (63 assertions, 55 unsafe assertions, 20 non-null assertions). One assertion can trigger two rules. No other `no-unsafe-*` or `no-console` findings exist in non-test code. Tests have 198 findings, or 219 across the standard's rules once the current test override is removed (assertions 132, unsafe assertions 42, non-null 24, other `no-unsafe-*` 21). Much of the server share disappears when handlers are rewritten, so enable the rules per package as code moves.

## 5. Observability is already partly on

Alchemy enables Workers Logs with invocation logs when `observability` is omitted. The gap is explicit settings, traces and structured application logs, not logging itself.

## 6. Rate limits are approximate

The binding counts per Cloudflare location and is eventually consistent. Treat it as abuse protection; keep Better Auth's database limit for sign-in.

## 7. Test startup cost hides test cost

The measured baseline is 20 files and 251 tests in 87.68 s, with 22.04 s spent creating jsdom environments and about 16% running tests. Moving pure tests to the Node environment is the main lever.
