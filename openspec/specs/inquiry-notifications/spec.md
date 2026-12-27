# inquiry-notifications Specification

## Purpose

Let the travel desk recover failed notifications while preserving each saved inquiry.

## Requirements

### Requirement: Durable acceptance

An accepted inquiry SHALL create exactly one durable notification job with its record. Acceptance SHALL depend on storage and remain independent of provider availability.

#### Scenario: Storage failure

- **WHEN** either record cannot be persisted
- **THEN** neither survives, no email is sent and the browser receives a failure.

#### Scenario: Unavailable mail

- **WHEN** the provider is unavailable after commit
- **THEN** the traveler receives the usual 201 and the inquiry remains visible to authorized staff.

### Requirement: Exclusive sending

Only one sender SHALL claim a due job. Confirmed deliveries SHALL never be sent again by automated processing.

#### Scenario: Competing attempts

- **WHEN** two processors receive the same pending job
- **THEN** only one initiates delivery and subsequent runs skip a confirmed job.

#### Scenario: Lost wakeup

- **WHEN** an accepted job has never been attempted because the request ended early
- **THEN** scheduled recovery picks it up without another submission.

### Requirement: Safe recovery

The service SHALL bound send time and retries, record final failures and isolate uncertain outcomes for review.

#### Scenario: Transient refusal

- **WHEN** the provider confirms a retryable failure without accepting the message
- **THEN** later attempts use increasing delays and stop on success or at the attempt limit.

#### Scenario: Uncertain send

- **WHEN** a timeout or interrupted send leaves acceptance unknown
- **THEN** staff can identify the job for reconciliation and automatic processing does not resend it blindly.

#### Scenario: Terminal error

- **WHEN** a permanent refusal occurs or attempts run out
- **THEN** the job is marked failed and an error is logged without inquiry content or contact details.
