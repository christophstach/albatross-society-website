# Proposal

## Why

Administrators and travelers can receive malformed data that the browser currently accepts through casts. Server validation alone cannot detect this mismatch.

## What Changes

- Define browser-safe Effect schemas, endpoint descriptors and typed failures in packages/contracts.
- Decode browser inputs, server responses and SSR snapshots, including auth, media and admin operations.
- Check coverage against registered routes and browser call sites.

## Capabilities

### New Capabilities

- `browser-api-contracts` covers what callers can send, receive and safely reject across site and API boundaries.

### Modified Capabilities

None.

## Impact

Affects all 16 current /api path patterns, stores, admin UI and handlers. Preserve wire compatibility. Obtain approval for shared workspace dependencies and any public API edits before making them.
