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

Adds a D1 table. Update inquiries, inquiry-email and Alchemy scheduling. Add a notification status to the administrator inquiry response. No historical mail replay, new provider or public API change.

## Approval

On 2026-12-27 the user approved:

- the new `inquiry_notifications` table, with existing tables unchanged
- the added `notification` field in the admin inquiry response
- a background job every five minutes, at most 7 attempts and no automatic resend of uncertain cases
- a push that deploys staging, followed by one synthetic staging inquiry that sends a real email

Production needs separate approval. `upgrade-drizzle-v1` is implemented and deployed to staging. Only its task 4.3, the manual staging confirmation, is open. The user knows this and approved going ahead.
