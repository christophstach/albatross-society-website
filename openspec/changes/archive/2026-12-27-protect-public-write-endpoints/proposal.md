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

## Approval

On 2026-12-27 the user approved the following for local implementation, and later that day for deployment to staging. Production needs separate approval.

- Two new required inquiry fields: an empty honeypot and an elapsed time of at least 3000 ms.
- Quotas per IP and minute: inquiry 5, auth 10, admin 60, upload 20.
- New 403, 413, 429 and 503 rejections, including blocking inquiries while the limiter is down.
- Inquiry forms that are already open need a reload.
