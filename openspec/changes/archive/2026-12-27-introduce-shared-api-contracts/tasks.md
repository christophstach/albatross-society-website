# Tasks

## 1. Contract package

- [x] 1.1 Obtain approval for the new workspace package, and record it in proposal.md
- [x] 1.2 Create source-only `packages/contracts` depending on `effect`, and verify `pnpm typecheck` and a test that rejects server, Solid and Cloudflare imports
- [x] 1.3 Move shared input limits, locale codes and domain schemas into it, and verify existing validation tests pass unchanged
- [x] 1.4 Record current responses for every operation as test fixtures, including errors, redirects, HEAD and 304, and verify that they contain only synthetic data

## 2. Operations

- [x] 2.1 Define public journey, site media, media and inquiry operations, and verify each fixture encodes and decodes without changes
- [x] 2.2 Define auth operations, including the Google redirect, and verify statuses and headers
- [x] 2.3 Define admin operations and typed failures, and verify every fixture and an unknown failure body
- [x] 2.4 Compare all methods and patterns in `router.ts` with the contract in a test, and verify that removing one definition fails it
- [x] 2.5 Use the shared schemas in handlers, and verify malformed input returns the documented failure without changes to data

## 3. Browser client

- [x] 3.1 Add the browser client, and verify success, typed failure, unknown failure, malformed success and network failure in unit tests
- [x] 3.2 Convert `journeysStore`, `siteMediaStore` and the embedded page snapshot, and verify fallback content, malformed snapshots and hydration parity
- [x] 3.3 Convert the inquiry form, and verify localized recovery in all three locales
- [x] 3.4 Convert sign-in, session and logout, and verify that only Google sign-in addresses are opened and expired sessions return to sign-in
- [x] 3.5 Convert admin journeys, inquiries and media, and verify malformed responses show a recoverable error and private data stays out of shared caches
- [x] 3.6 Restrict direct `fetch` outside the client in lint, and verify that a sample violation fails

## 4. Integration

- [x] 4.1 Compare public page bundle sizes before and after, and verify at most 15 KiB of added gzip or apply the thin wrapper from design.md
- [x] 4.2 Document how to add an operation in `AGENTS.md`, and verify the steps against one existing operation
- [x] 4.3 Run `pnpm check` and verify it passes without warnings
- [x] 4.4 Verify an export of staging journeys and media against the response schemas (published journeys and site images through the public endpoints of staging and production; drafts and the media library were not checked)
