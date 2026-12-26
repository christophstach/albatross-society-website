# Tasks

## 1. Approval and Worker entry

- [ ] 1.1 Verify that `upgrade-drizzle-v1` is complete and `pnpm db:generate` finds no changes
- [ ] 1.2 Obtain approval for the new table and the added admin response field, and record it in proposal.md
- [ ] 1.3 Add `src/worker.ts` around `virtual:solid-ssr-handler` with an empty `scheduled` handler, and verify pages, assets and hydration through `pnpm dev`, `pnpm build` and the existing tests

## 2. Durable jobs

- [ ] 2.1 Add `inquiry_notifications` to the schema and generate its migration, and verify that it only creates the new table and index
- [ ] 2.2 Write the inquiry and job through `db.batch()`, and verify that a failure of either insert leaves neither row
- [ ] 2.3 Add the conditional claim, and verify that two competing processors produce one sender
- [ ] 2.4 Verify that deleting an inquiry removes its job

## 3. Delivery

- [ ] 3.1 Add the pure transition function, and verify every provider code, each delay, the seventh attempt, timeouts and stale claims in unit tests with fixed times
- [ ] 3.2 Send claimed jobs with a 10-second limit and store the result, and verify success, temporary refusal, permanent refusal and unknown outcomes with a fake mail binding
- [ ] 3.3 Start the first attempt through `waitUntil`, and verify that the browser receives 201 when mail fails or never answers
- [ ] 3.4 Process up to 20 due jobs in `scheduled` and attach the five-minute cron in Alchemy, and verify recovery of an unattempted job and that confirmed jobs are skipped
- [ ] 3.5 Log final and uncertain outcomes with job ID and code only, and verify that logs contain no inquiry values

## 4. Staff visibility

- [ ] 4.1 Add `notification` to the admin inquiry response, and verify each state, `null` for older inquiries and unchanged access denial
- [ ] 4.2 Label uncertain and failed notifications in `InquiryList`, and verify the text, dark mode, forced colors and axe results
- [ ] 4.3 Replace the README statement that failed sends are not retried with the new behavior and review steps, and verify it against the transition table

## 5. Integration

- [ ] 5.1 Run `pnpm check` and verify it passes without warnings
- [ ] 5.2 After approval to deploy, verify on staging that a synthetic inquiry is sent once and a forced temporary failure recovers through the schedule
