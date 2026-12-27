# Proposal

## Why

Maintainers need reproducible migrations for the notification work. Drizzle 0.x has eight committed SQL files and no tracked snapshot history.

## What Changes

- Move ORM and Kit together to compatible v1 releases and integrate Effect Schema with D1 records.
- Establish a verified generation baseline that preserves migration identities and existing data.
- Test fresh and populated installations, including Better Auth.

## Capabilities

### New Capabilities

- `d1-migrations` covers how releases evolve D1 without replaying history or losing stored journeys, sessions and inquiries.

### Modified Capabilities

None.

## Impact

Affects apps/web/drizzle, drizzle.config.ts, database adapters, manifests, lockfile and Alchemy migration discovery. Obtain major dependency and migration plan approval first. No table rebuild or historical SQL edit is authorized.

## Approval

On 2026-12-27 the user approved:

- the major upgrade to a pinned Drizzle v1 release candidate
- moving the eight migration files unchanged into folders
- read-only access to the staging and production migration lists
- a later push that deploys staging

Production deployment needs separate approval.

On 2026-12-27 the user compared `drizzle_migrations` on staging and production with the eight expected names and hashes and confirmed that they match.
