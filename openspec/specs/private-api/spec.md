# private-api Specification

## Purpose

Keep customer data and provider credentials out of the public website while visitors and administrators use the same addresses as before.

## Requirements

### Requirement: Private reachability

The API SHALL be reachable only through the website and SHALL have no public address of its own.

#### Scenario: Direct access

- **WHEN** someone requests the API without going through the website
- **THEN** no public hostname, route or preview address answers.

#### Scenario: Same-origin access

- **WHEN** a browser calls an existing `/api/*` address on the website
- **THEN** it receives the same status, body, cookies and caching headers as before the separation.

### Requirement: Least privilege

The website SHALL hold no database, media storage, mail or sign-in credentials.

#### Scenario: Website configuration

- **WHEN** a maintainer inspects the deployed website's bindings
- **THEN** they find static assets, the private API connection and public site settings only.

### Requirement: Public pages without the API

Public pages SHALL remain available in every locale when the API cannot answer.

#### Scenario: API unavailable during rendering

- **WHEN** a visitor opens a localized journey page while the API fails
- **THEN** the page renders with the built-in journey content, its SEO metadata and one main heading.

#### Scenario: API unavailable for a browser call

- **WHEN** a browser calls `/api/*` while the API fails
- **THEN** the response is 503 with a safe message and is not cached.

#### Scenario: Social preview unavailable

- **WHEN** a cover preview cannot be produced
- **THEN** the site serves the existing static preview image.

### Requirement: Administrator access

Administrator pages and operations SHALL require a session that the API has verified.

#### Scenario: Valid session

- **WHEN** an approved administrator opens an admin page
- **THEN** the page loads and its operations succeed.

#### Scenario: Missing or revoked session

- **WHEN** a visitor without a valid approved session opens an admin page
- **THEN** they are redirected to sign-in and no private data is sent.

#### Scenario: Verification unavailable

- **WHEN** the API cannot verify a session
- **THEN** access is denied.

### Requirement: Data continuity

The separation SHALL keep the existing database, media and administrator accounts for each stage.

#### Scenario: Cutover

- **WHEN** a stage moves to the separate API
- **THEN** stored journeys, media, inquiries and accounts are unchanged and no storage resource is replaced.
