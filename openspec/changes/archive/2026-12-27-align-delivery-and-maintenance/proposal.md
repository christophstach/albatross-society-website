# Proposal

## Why

Maintainers run duplicate checks on main and risk automated selection of experimental package builds. Static responses also lack the CSP applied to rendered pages.

## What Changes

- Keep the PR gate and a single main release gate, preserving stage restrictions, pause behavior and manual previews.
- Restrict Alchemy and Drizzle versions to stable and numbered beta or RC releases.
- Set a static content policy and verify SSR nonce handling, caching and non-production indexing.

## Capabilities

### New Capabilities

- `release-safeguards` covers how releases select dependencies, verify builds and protect served assets.

### Modified Capabilities

None.

## Impact

Affects workflows, renovate.json, public/_headers and header tests. Preserve environment permissions and existing action pins. No new dependency or public API edit planned.
