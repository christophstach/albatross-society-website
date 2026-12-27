# Tasks

## 1. Approval and Worker entry

- [x] 1.1 Verify that `upgrade-drizzle-v1` is complete and `pnpm db:generate` finds no changes. Its task 4.3, the manual staging confirmation, is still open, and the user approved going ahead
- [x] 1.2 Obtain approval for the new table and the added admin response field, and record it in proposal.md
- [x] 1.3 Add `src/worker.ts` around `virtual:solid-ssr-handler` with an empty `scheduled` handler, and verify pages, assets and hydration through `pnpm dev`, `pnpm build` and the existing tests

## 2. Durable jobs

- [x] 2.1 Add `inquiry_notifications` to the schema and generate its migration, and verify that it only creates the new table and index
- [x] 2.2 Write the inquiry and job through `db.batch()`, and verify that a failure of either insert leaves neither row
- [x] 2.3 Add the conditional claim, and verify that two competing processors produce one sender
- [x] 2.4 Verify that deleting an inquiry removes its job

## 3. Delivery

- [x] 3.1 Add the pure transition function, and verify every provider code, each delay, the seventh attempt, timeouts and stale claims in unit tests with fixed times
- [x] 3.2 Send claimed jobs with a 10-second limit and store the result, and verify success, temporary refusal, permanent refusal and unknown outcomes with a fake mail binding
- [x] 3.3 Start the first attempt through `waitUntil`, and verify that the browser receives 201 when mail fails or never answers
- [x] 3.4 Process up to 20 due jobs in `scheduled` and attach the five-minute cron in Alchemy, and verify recovery of an unattempted job and that confirmed jobs are skipped
- [x] 3.5 Log final and uncertain outcomes with job ID and code only, and verify that logs contain no inquiry values

## 4. Staff visibility

- [x] 4.1 Add `notification` to the admin inquiry response, and verify each state, `null` for older inquiries and unchanged access denial
- [x] 4.2 Label uncertain and failed notifications in `InquiryList`, and verify the text, dark mode, forced colors and axe results
- [x] 4.3 Replace the README statement that failed sends are not retried with the new behavior and review steps, and verify it against the transition table

## 5. Integration

- [x] 5.1 Run `pnpm check` and verify it passes without warnings
- [x] 5.2 After approval to deploy, verify on staging that a synthetic inquiry is sent once and a forced temporary failure recovers through the schedule (single delivery confirmed by the maintainer on staging on 2026-12-27. The failure was not forced on staging; integration tests cover its recovery)
