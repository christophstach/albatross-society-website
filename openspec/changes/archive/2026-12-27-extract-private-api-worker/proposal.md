# Proposal

## Why

The public SSR Worker currently has direct access to D1, media, mail and Google secrets. Maintainers need a smaller trust boundary without changing visitor URLs or administrator sign-in.

## What Changes

- Move server operations and credentials into a private apps/api Worker using Effect HttpApi.
- Keep same-origin web routing, SSR, sitemap, cover previews and authorized sessions working through a private service binding.
- Preserve resource identities across both stages and local development.

## Capabilities

### New Capabilities

- `private-api` covers which operations the website may delegate and which privileges stay private.

### Modified Capabilities

None.

## Impact

Changes the workspace, Alchemy resources, middleware, auth and server tests. Approve dependencies, binding changes and API migration before implementation. Preserve public behavior and avoid destructive resource replacement.

## Approval

On 2026-12-27 the user approved the new workspace `apps/api` with its binding and architecture changes for local implementation only, without a push or a deployment. This includes using packages that the repository already contains. A package that is new to the lockfile needs separate approval.

Deploying to staging needs an infrastructure plan and a separate approval. Production needs another one.

## State of the Earlier Changes

Checked on 2026-12-27. The write protection, notification and contract changes are implemented and on staging. The contract change is archived. `protect-public-write-endpoints` (4.2, 4.3) and `make-inquiry-delivery-reliable` (5.2) stay open only for the user's manual checks. They do not block local work.
