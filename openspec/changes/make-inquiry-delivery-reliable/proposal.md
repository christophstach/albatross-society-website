# Proposal

## Why

A provider failure after an inquiry is saved currently leaves only a log entry. Administrators need recoverable delivery without asking travelers to submit again.

## What Changes

- Persist one notification job atomically with each new inquiry.
- Claim jobs exclusively, recover missed work and retry known transient failures within fixed limits.
- Distinguish confirmed sends, uncertain delivery and final failures. Preserve the existing success response.

## Capabilities

### New Capabilities

- `inquiry-notifications` covers how saved inquiries trigger durable, deduplicated administrator notifications.

### Modified Capabilities

None.

## Impact

Requires approval for an additive D1 schema migration. Update inquiries, inquiry-email and Alchemy scheduling. Add a notification status to the administrator inquiry response. No historical mail replay, new provider or public API change.
