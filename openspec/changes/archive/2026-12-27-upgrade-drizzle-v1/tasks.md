# Tasks

## 1. Approval and evidence

- [x] 1.1 Obtain approval for the major dependency upgrade and the migration file move, and record it in proposal.md
- [x] 1.2 Read `drizzle_migrations` on staging and production, and verify that all eight names and hashes match the files. Stop on any difference
- [x] 1.3 Commit a SHA-256 list of the eight SQL files, and verify it with a unit test

## 2. Migration history

- [x] 2.1 Move the eight files into timestamped folders without edits, update tests that read the old paths, and verify hashes and order
- [x] 2.2 Replace four `.unique()` columns with `uniqueIndex()` using the live index names, and verify that the schema matches a fully migrated SQLite database, including index names
- [x] 2.3 Upgrade ORM and Kit to the same exact release candidate, remove the `@esbuild-kit` override if unused, and verify `pnpm install --frozen-lockfile` and `pnpm typecheck`
- [x] 2.4 Add the baseline snapshot beside migration 0007, and verify that `pnpm db:generate` finds no changes
- [x] 2.5 Add a test that runs Alchemy's migration pipeline against a database recorded under the old names, and verify that no SQL runs, names update and rows remain
- [x] 2.6 Add the same test for an empty database, and verify that both databases have the same schema

## 3. Record decoding

- [x] 3.1 Derive record schemas with `drizzle-orm/effect-schema`, override JSON columns with domain schemas, and verify valid, malformed and historical rows in unit tests
- [x] 3.2 Decode rows in the journey, inquiry and media repositories, and verify typed storage errors in integration tests without row contents in logs
- [x] 3.3 Verify Google sign-in, session lookup, revocation and rate limiting with Better Auth against the upgraded adapter

## 4. Integration

- [x] 4.1 Document migration generation, the folder layout and recovery in the README, and verify each command as written
- [x] 4.2 Run `pnpm check` and `pnpm dev`, and verify that local migrations apply and the site loads
- [x] 4.3 After approval to deploy, record a restore point, deploy staging, and verify eight applied rows, unchanged data counts and existing sessions (restore point 2026-12-27T13:16:36Z; rows, data and sign-in confirmed by the maintainer on staging on 2026-12-27)
