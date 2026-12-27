# browser-api-contracts Specification

## Purpose

Keep browser and service expectations consistent for each public and administrator operation.

## Requirements

### Requirement: Complete operation coverage

Every browser API method and path SHALL have a shared contract for inputs, successful responses, failure modes and relevant headers.

#### Scenario: Missing coverage

- **WHEN** a registered operation or browser call lacks a matching contract
- **THEN** verification identifies the uncovered method and path and fails.

#### Scenario: Non-JSON operation

- **WHEN** a client receives a Google redirect, streamed image, HEAD or 304 response
- **THEN** the declared status, body rules and relevant headers are respected without attempting JSON parsing.

### Requirement: Boundary validation

Clients and servers SHALL validate untrusted inputs and results before use and retain the established wire format for valid callers.

#### Scenario: Bad input

- **WHEN** a caller bypasses the browser and submits malformed data
- **THEN** the handler returns a documented validation failure without mutation.

#### Scenario: Invalid success

- **WHEN** a journey snapshot, admin list or sign-in URL violates its response schema
- **THEN** the client avoids rendering untrusted data or navigating and displays a recoverable localized failure.

#### Scenario: Access denied

- **WHEN** a session expires during an administrator operation
- **THEN** the client recognizes the denial, keeps private data out of shared caches and offers reauthentication.

#### Scenario: Unexpected failure

- **WHEN** an endpoint returns an unknown failure payload
- **THEN** the client shows a safe fallback without exposing raw provider errors.
