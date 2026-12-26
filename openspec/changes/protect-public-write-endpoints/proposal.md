# Proposal

## Why

Travelers need reliable access to the inquiry form. The current handler parses unbounded JSON before validation and lacks abuse controls, while sign-in relies on Better Auth alone.

## What Changes

- **BREAKING** Require same-origin browser writes and valid timing and honeypot fields on inquiries. Reject oversized requests before parsing.
- Apply Workers rate limits to all mutations including sign-in and logout. Preserve OAuth callback behavior and admin authorization.
- Keep drafts intact and show accessible retry feedback in every locale.

## Capabilities

### New Capabilities

- `browser-write-protection` covers how the site admits or rejects browser writes before any business action.

### Modified Capabilities

None.

## Impact

Change InquiryForm, dictionaries, server/api, auth and Alchemy bindings. Obtain approval for the public request and rejection contract, including stale clients, before implementation. No database changes.
