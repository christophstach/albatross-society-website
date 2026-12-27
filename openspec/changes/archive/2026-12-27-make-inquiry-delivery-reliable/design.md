# Design

## Context

See proposal.md for motivation. The inquiry handler inserts one row, then calls `notifyInquiry` through `waitUntil`. That function sends once and catches every error. Cloudflare Email Service documents error codes but no idempotency key, and it does not say whether a failed call may still have been accepted.

This change follows `upgrade-drizzle-v1`, which provides reliable migration generation.

## Goals / Non-Goals

**Goals:**

- Recover from outages and interrupted requests with one small job table.

**Non-Goals:**

- Exactly-once delivery, a manual resend button, a queue or notifications for existing inquiries.

## Decisions

### Store the job with the inquiry

Add `inquiry_notifications`:

| Column                  | Purpose                                                                        |
| ----------------------- | ------------------------------------------------------------------------------ |
| `inquiry_id`            | Primary key and unique job key. References `inquiries` and is deleted with it. |
| `state`                 | `pending`, `sending`, `sent`, `uncertain` or `failed`                          |
| `attempts`              | Number of claims                                                               |
| `next_attempt_at`       | Earliest next claim                                                            |
| `claimed_at`            | Start of the current attempt                                                   |
| `last_error`            | Provider code, or one of the website's own codes below                         |
| `message_id`, `sent_at` | Confirmation from the provider                                                 |

Index `state` with `next_attempt_at`. `createInquiry` writes both rows through `db.batch()`, which D1 runs as one transaction. The email is built from the inquiry row when it is sent, so customer details are not copied.

A Cloudflare Queue would add another resource and still need this table to prevent duplicates.

### Claim before sending

One conditional update moves a due job from `pending` to `sending`, increments `attempts` and returns the row. A processor that receives no row stops. A result is stored only while the job is still `sending` with the same `attempts`, so a late answer cannot change a job that became `uncertain`. The request starts a first attempt through `waitUntil`, and a cron job every five minutes handles up to 20 due jobs.

### Classify results conservatively

| Result                                                                                                    | Next state             |
| --------------------------------------------------------------------------------------------------------- | ---------------------- |
| Message ID returned                                                                                       | `sent`                 |
| Mail binding missing (`MAIL_BINDING_MISSING`), or inquiry row unreadable (`INQUIRY_UNREADABLE`)           | `pending` with a delay |
| `E_RATE_LIMIT_EXCEEDED`, `E_DAILY_LIMIT_EXCEEDED`, `E_EMAIL_SENDING_NOT_READY`, `E_INTERNAL_SERVER_ERROR` | `pending` with a delay |
| Any other provider code, or a `TypeError` for a malformed message (`INVALID_MESSAGE`)                     | `failed`               |
| No answer within 10 seconds (`TIMEOUT`), or an error without a code (`UNKNOWN_ERROR`)                     | `uncertain`            |
| An answer without a message ID (`MESSAGE_ID_MISSING`)                                                     | `uncertain`            |
| `sending` for more than 5 minutes (`INTERRUPTED`)                                                         | `uncertain`            |

Delays are 1 minute, 5 minutes, 30 minutes, 2 hours, 8 hours and 24 hours. They are minimums, because retries wait for the next five-minute run. The seventh failed attempt is final. The last delay outlasts a daily quota. `Effect.timeout` bounds each attempt, and a pure function chooses the next state.

Without a mail binding or a readable inquiry, nothing was sent, and a corrected deployment or row can still deliver the message.

Cloudflare describes `E_INTERNAL_SERVER_ERROR` as temporary unavailability. Treating it as a refusal is our interpretation.

### Run the schedule in the website Worker for now

Set `main` to `src/worker.ts`, which exports the fetch handler from `virtual:solid-ssr-handler` and adds `scheduled`. The virtual handler accepts only a request, so the entry attaches `waitUntil` to it, where the API already looks for it. Attach `crons: ["*/5 * * * *"]` in Alchemy. `extract-private-api-worker` later moves both to the API Worker. Waiting for that change would delay the recovery travelers need now.

### Show delivery status to staff

Add `notification: { state, attempts, lastError } | null` to each item in the admin inquiry list. Older inquiries return `null`. A job row that cannot be read appears as `uncertain` with `UNREADABLE_JOB`, so it does not hide the inquiry or look like an older one. The response to an update does not include the field, and the list keeps the value it has. `InquiryList` labels `uncertain` and `failed` items with text as well as color. Staff check the mailbox and use the existing inquiry status to record follow-up.

## Risks / Trade-offs

- [A temporary provider error may follow an accepted message] → A rare duplicate reaches only the internal travel desk.
- [An interrupted Worker after acceptance leaves `sending`] → It becomes `uncertain` for review and is not resent.
- [The custom Worker entry could change page rendering] → Verify the entry with `pnpm dev`, the production build and the hydration tests before adding delivery logic.

## Migration Plan

Approve the additive table first. Alchemy applies it before the new Worker code. The previous release ignores the table, so rolling back the Worker is safe, but inquiries created meanwhile have no job. No jobs are created for earlier inquiries. On staging, submit a synthetic inquiry, then test a forced transient failure.
