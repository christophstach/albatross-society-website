# Phase 2: Drizzle v1 - Context

**Gathered:** 2026-12-26
**Status:** Ready for planning

<domain>
## Phase Boundary

The database layer in `apps/web` runs on a pinned Drizzle v1 release candidate. The eight applied migrations move to the v1 folder layout with unchanged SQL, and Alchemy treats them as already applied. Rows are decoded through derived Effect schemas, the first journey is seeded by a migration, and the list queries use new indexes. The files stay in `apps/web`; Phases 3 and 4 move them to `apps/api`.

</domain>

<decisions>
## Implementation Decisions

### Migration and seeding

- The seeding migration inserts Across Iberia only if the `journeys` table has no rows. A deleted Across Iberia must not return while other journeys exist. — **Reversibility:** one-way — once it has run on production, changing the result needs another data migration.
- All eight migrations are converted in one commit, byte for byte, before any new migration is generated. This was decided for the milestone; the tested path is in `.planning/research/PITFALLS.md`, section 1. — **Reversibility:** one-way — Alchemy's remote migration history depends on it.
- Before the first push that contains the converted layout, a read-only query on the staging and production D1 databases confirms that every `drizzle_migrations` row has a hash. The user approved this query for both databases on 2026-12-26. It may read only that table. If a hash is missing, stop and ask.
- The orchestrator runs that remote query and the push. Executors do neither.

### Damaged content

- If a stored journey cannot be decoded, visitors do not see it: lists show the other journeys, and its own page returns "not found". The error is logged with the journey's id or slug and without its content. There is no new admin UI for this.

### Decided autonomously

- [Versions] Q: "Which Drizzle version?" → Selected: "the same exact v1 release candidate for `drizzle-orm` and `drizzle-kit`, `1.0.0-rc.6` unless research finds a reason for a newer one" — only a version number changes
- [Indexes] Q: "Which indexes?" → Selected: "`inquiries(status, created_at)`, `inquiries(created_at)` and `journeys(status, sort_order, created_at)`, each checked with EXPLAIN QUERY PLAN against the real list queries" — an index can be dropped without touching data
- [Decoding] Q: "Which schemas decode JSON columns?" → Selected: "derive row schemas with `drizzle-orm/effect-schema` and reuse the existing journey Effect schemas for JSON columns where they fit" — internal code only
- [Batches] Q: "Where is `db.batch()` used?" → Selected: "only where one operation makes several writes; single-statement writes stay as they are" — internal code only

### Claude's Discretion

- How the admin list and admin detail handle a journey that cannot be decoded, as long as one damaged row does not break the whole list and the error is logged. The user decided only what visitors see.

</decisions>

<code_context>

## Existing Code Insights

### Reusable Assets

- `apps/web/src/server/journeys.ts`: Effect schemas for journey input, `rowToJourney` and `rowToJourneyRecord`
- `apps/web/src/content/journeys/across-iberia.ts`: the content the seeding migration has to contain. Migrations 0006 and 0007 update the same row, so on a fresh database the seed runs after them and must hold the current content.

### Established Patterns

- `ensureSeededJourneys` in `apps/web/src/db/seed.ts` runs at the start of five read functions in `apps/web/src/server/journeys.ts`; all five calls go away.
- Tests apply the real SQL files to `node:sqlite` behind a small D1 adapter. Three suites read flat paths under `apps/web/drizzle/`: `server/auth.integration.test.ts`, `db/google-migration.integration.test.ts` and `db/across-iberia-migration.integration.test.ts`.
- Test naming from Phase 1: `*.integration.test.ts(x)` for database and route tests, any other test file is a unit test.

### Integration Points

- `infra/alchemy.run.ts`: `migrations.dir` is `../apps/web/drizzle` and the bookkeeping table is `drizzle_migrations`
- `apps/web/drizzle.config.ts`, `apps/web/src/db/client.ts` and the Better Auth Drizzle adapter in `apps/web/src/server/auth.ts`
- Each push to `main` deploys staging and applies new migrations there. Production is deployed only by a manual run.

</code_context>

<specifics>
## Specific Ideas

- Migrations must stay backward-compatible with the code that is already running.
- Success criterion 4: deleting the last journey leaves the list empty.

</specifics>

<deferred>
## Deferred Ideas

- Marking damaged journeys in the admin list. The user chose to hide them without an admin marker in this phase.

</deferred>
