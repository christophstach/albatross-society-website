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

Operation addresses, failure statuses, limits and the public guards are separate modules without the Schema runtime, so public pages can import them.

Exporting schemas from `apps/web/src/server` would risk pulling server code into the browser bundle.

### Preserve the current wire format

Failures are encoded as `{ error: string }` with their existing status codes. Typed failures such as `RateLimited`, `PayloadTooLarge`, `Unauthorized` and `ServiceUnavailable` are selected from the status in the client. Adding a `_tag` field would be a public API edit without a current need.

Dates remain ISO strings. Response schemas ignore unknown fields, so a newer server can add fields during deployment.

### Describe non-JSON operations explicitly

The Google callback, media stream and 304 responses declare status and headers without a JSON body. Media stays an `<img>` source and needs no client method.

The contract declares only GET. `HttpRouter` answers HEAD from GET without a body, which is also what the current router does.

### Use one small browser client

The client is a thin `fetch` wrapper that reads addresses from the contract. It returns typed results and never throws. The status alone selects the failure, because Cloudflare can answer 429 in plain text before the Worker runs. Sign-in URLs must be `https://accounts.google.com` addresses before navigation.

`HttpApiClient` was measured first and adds about 70 KiB of gzip to a page. The Schema runtime alone adds about 28 KiB. Both exceed the limit of 15 KiB on public pages, and loading the runtime later would not reduce what visitors download. So the two sides check responses differently:

- Admin pages check them with the contract schemas.
- Public pages use small guards in `packages/contracts/src/guards.ts`. Their types come from the schemas. A test changes every field of recorded responses and requires the same answer from guard and schema.

Stores keep the current built-in content when a response is malformed. Admin screens show a recoverable error, and 401 returns to sign-in.

### Recover an unreadable page snapshot before hydration

The snapshot is checked synchronously with the journey guard. If it is unreadable, client setup fetches the journeys before hydration starts. Falling back to the built-in journeys at once would hydrate with other content than the server rendered. A browser test of that showed a 404 message below the page of a journey that exists only in the database. The built-in journeys remain the last resort when that request fails as well.

### Check coverage from both ends

One test compares every method and pattern in the route table with the contract. A lint restriction on `fetch` in `apps/web/src`, outside the server directory and tests, prevents uncovered browser calls. The client disables it for its single call.

## Risks / Trade-offs

- [Stored data may fail the response schema and hide a page] → Run the schemas against all seeds and a staging export first. Fix data through the existing admin editor.
- [Synchronous snapshot checks could affect hydration] → Keep them synchronous, and check hydration in a browser with a readable and an unreadable snapshot.
- [A guard could drift from its schema] → The comparison test fails on any difference. Prefer schemas everywhere except on public pages.
- [The browser bundle grows] → Compare build output before and after, using the limit above.

## Migration Plan

Obtain approval for the new workspace package. Convert public reads, then the inquiry, auth and admin operations, keeping the site deployable after each group. Every step can be reverted separately because the wire format is unchanged.
