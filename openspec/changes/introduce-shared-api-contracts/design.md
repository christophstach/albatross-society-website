# Design

## Context

See proposal.md for motivation. `router.ts` serves 16 `/api` path patterns. Request schemas exist in `server/inquiries.ts`, `server/journeys.ts` and nearby modules, but responses have none. None of the 23 browser calls validates its result, and `journeysStore.ts` also casts the JSON snapshot embedded during rendering.

## Goals / Non-Goals

**Goals:**

- Define each operation once and use that definition on both sides.

**Non-Goals:**

- Moving handlers, changing addresses or changing the wire format. `extract-private-api-worker` does the first.

## Decisions

### Create `packages/contracts` as source-only

The package depends only on `effect` and exports TypeScript source, like `@albatross/ui`. It contains input limits, locale codes, domain schemas, failures and one `HttpApi` definition grouped into public, auth and admin operations. It imports nothing from the server, Solid or Cloudflare. A test checks its import graph.

Exporting schemas from `apps/web/src/server` would risk pulling server code into the browser bundle.

### Preserve the current wire format

Failures are encoded as `{ error: string }` with their existing status codes. Typed failures such as `RateLimited`, `PayloadTooLarge`, `Unauthorized` and `ServiceUnavailable` are selected from the status in the client. Adding a `_tag` field would be a public API edit without a current need.

Dates remain ISO strings. Response schemas ignore unknown fields, so a newer server can add fields during deployment.

### Describe non-JSON operations explicitly

The Google callback, media stream, HEAD and 304 responses declare status and headers without a JSON body. Media stays an `<img>` source and needs no client method.

### Use one small browser client

Derive the client with `HttpApiClient` over the Fetch layer. It returns typed results and never throws for expected failures. Sign-in URLs must be `https://accounts.google.com` addresses before navigation. If measurement shows more than 15 KiB of added gzip on public pages, keep the contract definitions and use a thin `fetch` wrapper with the same schemas.

Stores keep the current built-in content when decoding fails. Admin screens show the existing recoverable error, and 401 returns to sign-in. The page snapshot is decoded with the same journey schema before hydration.

### Check coverage from both ends

One test compares every method and pattern in the route table with the contract. A lint restriction on `fetch` in `apps/web/src`, outside the client module and server directory, prevents uncovered browser calls.

## Risks / Trade-offs

- [Stored data may fail the response schema and hide a page] → Run the schemas against all seeds and a staging export first. Fix data through the existing admin editor.
- [Synchronous snapshot decoding could affect hydration] → Keep it synchronous and extend the hydration parity test.
- [The browser bundle grows] → Compare build output before and after, using the limit above.

## Migration Plan

Obtain approval for the new workspace package. Convert public reads, then the inquiry, auth and admin operations, keeping the site deployable after each group. Every step can be reverted separately because the wire format is unchanged.
