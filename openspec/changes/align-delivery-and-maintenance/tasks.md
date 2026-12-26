# Tasks

## 1. Release checks

- [ ] 1.1 Remove the `push` trigger from `ci.yml`, keep its job name, and verify with a workflow linter or `gh workflow view` that pull requests still trigger it
- [ ] 1.2 Update the README's CI/CD section to describe one check per commit, and verify each statement against both workflow files
- [ ] 1.3 Check the branch protection settings with `gh api`, and verify no required check depends on a push run of CI

## 2. Dependency versions

- [ ] 2.1 Add the version pattern to the Drizzle and Alchemy groups in `renovate.json`, and verify with `renovate-config-validator`
- [ ] 2.2 Verify the pattern accepts `1.0.0`, `1.0.0-rc.7` and `2.0.0-beta.88`, and rejects `1.0.0-rc.5-ab785fc`

## 3. Static file protection

- [ ] 3.1 Add the static content policy and non-production hostname rules to `public/_headers`, and add a test that parses the file and checks the policy, existing cache rules and hostnames
- [ ] 3.2 Extend `middleware.integration.test.ts` to verify a fresh nonce per request, one policy per page in each locale and unchanged indexing headers

## 4. Integration

- [ ] 4.1 Run `pnpm check` and verify it passes without warnings
- [ ] 4.2 After the change reaches staging, verify with `curl -I` that an icon, a script, an image and a page each carry one content policy and `noindex`
- [ ] 4.3 Verify in the Actions history that the push to `main` ran the full check once
