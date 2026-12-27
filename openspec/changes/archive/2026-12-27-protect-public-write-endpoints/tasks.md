# Tasks

## 1. Approval and setup

- [x] 1.1 Obtain approval for the new inquiry fields and the 403, 413, 429 and 503 responses, and record it in proposal.md
- [x] 1.2 Add four rate-limit bindings to `infra/alchemy.run.ts` with separate namespace IDs per stage, and verify with `pnpm typecheck` and a test of the stage values in `deployment.test.ts`

## 2. Write admission

- [x] 2.1 Add pure functions for origin, declared size and quota key, and verify boundaries in unit tests
- [x] 2.2 Add the bounded body reader, and verify bodies at and one byte over the budget, with and without `Content-Length`, including that reading stops
- [x] 2.3 Require a quota group and budget for each mutation in `router.ts`, and verify a mutation without them fails type checking
- [x] 2.4 Run admission before handlers, and verify in integration tests that 403, 413, 429 and 503 leave the database, sessions, storage and mail untouched
- [x] 2.5 Verify that the Google callback and authenticated admin operations still work, and that an unauthenticated update still receives 401
- [x] 2.6 Verify that the bundled journey and an upload of exactly 10 MiB fit their budgets

## 3. Inquiry form

- [x] 3.1 Validate `website` and `elapsedMs` in the inquiry schema without storing them, and verify missing, malformed, filled, 2999 ms and 3000 ms cases in unit tests
- [x] 3.2 Add the honeypot and elapsed time to `InquiryForm`, and verify keyboard order, accessibility tree and timer restart in its integration test
- [x] 3.3 Add localized messages for early, oversized, limited and temporary failures in all three dictionaries, and verify that values remain, the alert is announced and axe passes in each locale
- [x] 3.4 Update README notes on rejected requests and quotas, and verify the values match the code

## 4. Integration

- [x] 4.1 Run `pnpm check` and verify it passes without warnings
- [x] 4.2 In `pnpm dev`, submit a valid inquiry, exceed the quota and sign in with Google, and verify the expected responses (local sign-in is not configured, so sign-in was checked on staging instead; confirmed by the maintainer on staging on 2026-12-27)
- [x] 4.3 After approval to deploy, repeat the checks on staging with synthetic details (rejections checked by request, sign-in and inquiry confirmed by the maintainer on staging on 2026-12-27)
