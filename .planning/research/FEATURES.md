# Feature Research

**Researched:** 2026-12-25. "Features" here are the capabilities the `default-stack` standard expects.

## Table stakes (required by the standard)

- Private API Worker, shared contracts, contract completeness test
- Drizzle v1, derived schemas, atomic batches, seeding by migration
- Full-strength type-safety lint
- Rate limits, body limits, `Origin` check, honeypot, minimum fill time
- Idempotent inquiry email with timeout and bounded retries
- JSON logs, spans, explicit observability settings
- Separate fast unit command with recorded timings

## Optional in the standard

- **TanStack Query core for admin.** Meant for signed-in apps that read a lot of server data. The admin area has about 20 `fetch` call sites in 7 files; contracts and a typed client already remove most of the duplication.
- **OTLP tracing across Workers.** Needs an external collector. Workers Logs plus spans work without one.

## Adjacent bugs (not part of the standard)

`coverImage` lost on duplicate, draft "View" links returning 404, 429 shown as "not configured", reveal elements stuck hidden after lazy navigation, admin CSS on public pages. Two others are fixed by the alignment itself: broken `waitUntil`, and automatic re-seeding after the last journey is deleted.
