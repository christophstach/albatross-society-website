# Design

## Context

See proposal.md for motivation. The current versions are ORM 0.45.4 and Kit 0.31.11. `apps/web/drizzle` holds eight flat SQL files with no journal or snapshots. Alchemy applies them and records each name and content hash in `drizzle_migrations`.

A scratch copy tested with `1.0.0-rc.6` and the installed Alchemy source showed:

- Kit v1 writes `<timestamp>_<name>/migration.sql` and ignores flat files. Its first `generate` recreates all eight tables.
- Once one such folder exists, Alchemy reads folders only. The eight flat files would count as removed, which stops deployment on existing databases, and a new database would miss them.
- Alchemy recognizes a renamed file by its hash and updates the recorded name without running it.
- With all eight files moved into folders and a baseline snapshot in the last one, `generate` finds no changes. A new table then produces only its own `CREATE TABLE`.
- The migrated tables match the schema's columns, foreign keys and indexed columns. Kit v1 now models `.unique()` as an inline constraint, while the live tables use named unique indexes.

## Goals / Non-Goals

**Goals:**

- Give Kit a correct baseline without running or changing historical SQL.

**Non-Goals:**

- Schema changes, table rebuilds or adopting Drizzle's Effect database driver.

## Decisions

### Move all history in one commit

Move each file unchanged to `<14-digit timestamp>_<existing name>/migration.sql`. Timestamps keep the current order and precede any new migration. A test compares each file with a committed SHA-256 list.

Leaving the files flat and hand-writing later migrations would keep the tooling gap. Adding a baseline migration would run `CREATE TABLE` against live tables.

### Store the baseline snapshot with migration 0007

Generate the snapshot from the schema in a temporary directory, then place only `snapshot.json` beside migration 0007. Discard the generated SQL.

First replace the four `.unique()` columns with `uniqueIndex()` using their existing names: `journeys_slug_unique`, `auth_rate_limit_key_unique`, `auth_session_token_unique` and `auth_user_email_unique`. The snapshot then describes the live tables, and later table changes cannot target the wrong constraint.

### Pin matching release candidates

Pin ORM and Kit to the same exact `1.0.0-rc.N`, starting from rc.6. The Better Auth adapter accepts `>=1.0.0-rc.1 <2.0.0`. Remove the `@esbuild-kit` override only if the lockfile no longer contains that package.

### Derive record schemas from tables

Use `drizzle-orm/effect-schema` for select schemas. Override JSON columns with the existing domain schemas, because `$type<T>()` performs no runtime check. No insert schemas are needed: the payload schemas validate input, and the repositories decode the rows that writes return.

Select JSON columns as text and parse them in the record schema. Drizzle's own parser would fail the whole query on one malformed value, without naming the row.

Decode rows in the repository functions. A row that fails produces a `StorageUnavailableError` and logs its table and id only. Admin requests return 503. Public pages must stay available, so they use the built-in journey with the same slug and status or the default image, and leave out a journey without a built-in copy.

## Risks / Trade-offs

- [Staging or production bookkeeping differs from the files] → Read `drizzle_migrations` on both stages before deployment and compare names and hashes. Stop on any mismatch.
- [Kit v1 leaves `NOT NULL` out of text primary keys in snapshots and new SQL, while the live tables have it] → The baseline still finds no changes. Add it by hand to new tables, and review any generated rebuild.
- [Release candidates can change] → Exact pins and Renovate's version filter. Each update repeats the no-change test.
- [Older rows may fail stricter decoding] → Test with all historical seeds and an exported staging copy before enabling it.
- [Redeploying an older commit after a new migration fails, because its files lack that migration] → Fix forward, or roll back only the Worker version.

## Migration Plan

1. Obtain approval for the major dependency upgrade and the file move.
2. Record a D1 Time Travel restore point for the stage.
3. Deploy staging. Confirm eight applied rows with new names, unchanged hashes and unchanged data counts.
4. Verify sign-in, journeys, media and inquiries, then repeat for production.
