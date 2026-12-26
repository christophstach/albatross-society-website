# Tasks

## 1. Rules and baseline

- [ ] 1.1 Copy the default-stack `lint/` files, and verify they match the originals byte for byte
- [ ] 1.2 Run the strict rules separately and record counts per file, and verify the total covers applications, packages, infrastructure and tests

## 2. Application code

- [ ] 2.1 Replace binding and environment assertions with inferred types and decoding, and verify missing and malformed bindings in tests
- [ ] 2.2 Replace remaining server assertions, including media streams and caching, and verify media integration tests
- [ ] 2.3 Replace array and lookup assumptions in map, preset and page code, and verify empty and boundary cases
- [ ] 2.4 Replace DOM and form assertions in components, and verify their existing interaction tests
- [ ] 2.5 Verify that the strict run reports no findings outside tests

## 3. Tests

- [ ] 3.1 Add typed helpers for bindings, elements and response bodies, and verify that each fails with a clear message
- [ ] 3.2 Convert server and database tests, and verify the same cases still run
- [ ] 3.3 Convert component and page tests, and verify the same cases still run
- [ ] 3.4 Add the missing reason to the suppression in `auth.integration.test.ts` or remove it, and verify every suppression names one rule and a reason

## 4. Enforcement

- [ ] 4.1 Extend `lint/type-safety.json`, remove conflicting settings and test overrides from `.oxlintrc.json`, and verify that one sample violation of each rule fails
- [ ] 4.2 Document the rules in `AGENTS.md`, and verify it matches the configuration
- [ ] 4.3 Run `pnpm check`, and verify it passes without warnings and with no fewer tests than before
