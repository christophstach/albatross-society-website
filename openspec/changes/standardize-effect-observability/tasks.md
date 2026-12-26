# Tasks

## 1. Logging module

- [ ] 1.1 Verify that `extract-private-api-worker` is complete
- [ ] 1.2 Create source-only `packages/observability` with JSON logging and the allowed fields, and verify output and rejected fields in unit tests
- [ ] 1.3 Verify that schema, database, mail and auth errors containing synthetic personal data produce records without it

## 2. Requests and jobs

- [ ] 2.1 Wrap website requests, remove incoming trace headers and start a trace, and verify forged headers are ignored
- [ ] 2.2 Pass the trace to the API and wrap its requests, and verify both records share one trace ID
- [ ] 2.3 Wrap scheduled notification jobs, and verify records contain job, attempt and code
- [ ] 2.4 Verify that a failing logger does not change status, body or headers
- [ ] 2.5 Route Better Auth logging through the module, and verify a failed sign-in contains no email, code, state or token

## 3. Service spans

- [ ] 3.1 Name repository, auth, media, inquiry and notification methods with `Effect.fn`, and verify span names and safe attributes with a test tracer

## 4. Platform settings

- [ ] 4.1 Declare logs and stage-specific trace sampling on both Workers, and verify types and the staging plan
- [ ] 4.2 Add an operator guide for finding a failed request or job to the README, and verify each query on staging

## 5. Integration

- [ ] 5.1 Run `pnpm check` and verify it passes without warnings
- [ ] 5.2 After approval to deploy, cause one failed request on staging, and verify that both records share a trace ID and searches for the synthetic details find nothing
- [ ] 5.3 Inspect invocation logs for a Google callback, and verify that they omit the query string or disable them
