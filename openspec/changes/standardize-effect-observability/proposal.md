# Proposal

## Why

Maintainers have limited context when a request or inquiry notification fails. They need correlated diagnostics that protect traveler and administrator data.

## What Changes

- Enable observability on each Worker and install structured Effect logging.
- Name service spans and propagate trace context over the private binding.
- Keep Cloudflare's automatic traces and invocation logs off, and keep sensitive fields out of every record.

## Capabilities

### New Capabilities

- `worker-observability` covers how operators correlate failures without exposing personal data or credentials.

### Modified Capabilities

None.

## Impact

Covers Alchemy, both Worker entry points and background jobs. No external trace export, vendor, dependency or secret is included. Adding one later needs separate approval.
