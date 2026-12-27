# worker-observability Specification

## Purpose

Let operators trace a failed request or notification across the website and API without exposing personal data.

## Requirements

### Requirement: Correlated records

Each Worker SHALL write structured records that identify the stage, service, operation and request or job.

#### Scenario: Failed browser request

- **WHEN** an API operation fails while serving a website request
- **THEN** an operator can find the website and API records using one shared trace identifier.

#### Scenario: Failed notification

- **WHEN** a scheduled notification attempt fails
- **THEN** its record names the job, attempt and failure code.

#### Scenario: Forged trace headers

- **WHEN** a visitor sends their own trace headers
- **THEN** the website starts a new trace and does not trust the supplied values.

### Requirement: Private records

Logs and traces SHALL exclude personal data, message contents, credentials, cookies and authorization values.

#### Scenario: Rejected inquiry

- **WHEN** an inquiry with contact details fails validation or storage
- **THEN** its records contain the operation and failure type, and none of the submitted values.

#### Scenario: Failed sign-in

- **WHEN** Google sign-in fails
- **THEN** its records exclude the email address, authorization code, state and session token.

### Requirement: Unaffected responses

Recording SHALL NOT delay or fail a visitor's request.

#### Scenario: Recording failure

- **WHEN** a log or trace cannot be written or exported
- **THEN** the visitor receives the same response as when recording succeeds.
