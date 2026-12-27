# d1-migrations Specification

## Purpose

Keep existing customer data intact and make database upgrades reproducible across environments.

## Requirements

### Requirement: Preserve migration history

An upgrade SHALL preserve applied migration identities and existing business and authentication data.

#### Scenario: Populated database

- **WHEN** a database through migration 0007 receives the tooling upgrade
- **THEN** no historical SQL runs again and existing journeys, media, inquiries, accounts and sessions remain usable.

#### Scenario: Fresh database

- **WHEN** a clean database receives the complete history and subsequent additions
- **THEN** it reaches the same table, index and constraint definitions as the upgraded database.

#### Scenario: No schema changes

- **WHEN** a maintainer generates a migration against an unchanged baseline
- **THEN** no duplicate table creation or other schema change is proposed.

### Requirement: Compatible releases

Pending schema changes SHALL be verified in staging first and applied before code that depends on them, with the previous release still usable.

#### Scenario: Migration failure

- **WHEN** a pending migration fails in staging
- **THEN** promotion stops and the previous code can continue using its schema.

#### Scenario: Destructive proposal

- **WHEN** a generated change drops or replaces existing data
- **THEN** release stops for separate approval, a compatibility plan and a recorded production restore point.
