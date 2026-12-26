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
