# Proposal

## Why

The current lint gate permits unchecked assertions in application code and tests. Maintainers need a single enforceable standard for future changes.

## What Changes

- Adopt the default-stack lint rules and plugin without weakened overrides.
- Replace casts, unchecked non-null assumptions and unsafe test fixtures. Explain each remaining suppression.
- Keep generated router output outside handwritten code checks.

## Capabilities

### New Capabilities

None. This change preserves runtime behavior.

### Modified Capabilities

None.

## Impact

Affects lint configuration, application internals and tests. No new dependency, schema or public contract planned. Escalate any required external behavior change separately.
