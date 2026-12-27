# release-safeguards Specification

## Purpose

Make each release pass one complete check, use intentional dependency versions and serve every file with suitable protection.

## Requirements

### Requirement: One release gate

Every pull request and every deployment SHALL pass the full project check, and one commit on `main` SHALL run it once.

#### Scenario: Pull request

- **WHEN** a pull request is opened or updated
- **THEN** the full check runs and nothing is deployed.

#### Scenario: Push to main

- **WHEN** a commit reaches `main`
- **THEN** the full check runs once and staging deploys only if it passes.

#### Scenario: Paused deployment

- **WHEN** automatic deployment is paused and a commit reaches `main`
- **THEN** the full check still runs and staging stays unchanged.

#### Scenario: Production

- **WHEN** a maintainer starts a production deployment from a branch other than `main`
- **THEN** the deployment is refused.

### Requirement: Intentional dependency versions

Automated updates SHALL offer only stable or numbered beta and release candidate versions of the database and infrastructure tools.

#### Scenario: Named test build

- **WHEN** a version such as `1.0.0-rc.5-ab785fc` is published
- **THEN** no update to it is proposed.

#### Scenario: Numbered release candidate

- **WHEN** a version such as `1.0.0-rc.7` has passed the minimum release age
- **THEN** it can be proposed.

### Requirement: Protected static files

Static files SHALL carry a restrictive content policy, and files on non-production addresses SHALL request no indexing.

#### Scenario: Static file

- **WHEN** a browser requests an icon, image, font or script file directly
- **THEN** the response includes the static content policy and keeps its existing caching rule.

#### Scenario: Rendered page

- **WHEN** a browser requests a page in any locale
- **THEN** it carries exactly one content policy with a nonce that is new for that request.

#### Scenario: Staging file

- **WHEN** a crawler requests a static file from staging or a `workers.dev` address
- **THEN** the response asks it not to index the file.
