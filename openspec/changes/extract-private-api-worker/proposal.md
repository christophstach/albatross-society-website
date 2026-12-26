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
