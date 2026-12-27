# browser-write-protection Specification

## Purpose

Protect traveler inquiries and administrator actions from unwanted or excessive writes.

## Requirements

### Requirement: Write admission

The site SHALL enforce origin, per-operation request size and rate limits on every browser mutation before executing business actions. Rejections SHALL leave records, sessions and outgoing mail unchanged.

#### Scenario: Wrong origin

- **WHEN** an inquiry, sign-in, logout or admin mutation lacks the configured site origin or sends another origin
- **THEN** the response is 403.

#### Scenario: Oversized request

- **WHEN** declared or streamed bytes exceed the route budget, even without a length header
- **THEN** the response is 413 and parsing stops.

#### Scenario: Request quota

- **WHEN** the caller exceeds the operation quota
- **THEN** the response is 429 with retry guidance.

#### Scenario: Unavailable limiter

- **WHEN** the protection service fails
- **THEN** the response is 503 and no write proceeds.

#### Scenario: Protected actions

- **WHEN** an unauthenticated caller meets every admission check for an admin update
- **THEN** the existing access denial still applies.

### Requirement: Inquiry form checks

The site SHALL require an empty honeypot and a valid minimum fill time, while preserving accessible recovery in English, Simplified Chinese and Traditional Chinese.

#### Scenario: Invalid form

- **WHEN** required protection fields are absent, malformed, filled by automation or too recent
- **THEN** the response is 400 and no inquiry is saved.

#### Scenario: Recovery

- **WHEN** a form receives a rejection or temporary failure
- **THEN** it retains entered values and announces localized guidance, with no keyboard stop on the trap.

#### Scenario: Legitimate submission

- **WHEN** valid data passes all checks at or after the minimum time
- **THEN** the site returns 201 with the saved identifier.

### Requirement: OAuth compatibility

Google callback navigation SHALL retain its own verification flow.

#### Scenario: Return from Google

- **WHEN** a valid approved Google identity returns through the callback with valid state
- **THEN** the browser can establish a session without supplying inquiry fields or a same-origin POST header.
