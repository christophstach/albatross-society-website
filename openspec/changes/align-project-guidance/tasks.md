# Tasks

## 1. Current corrections

- [ ] 1.1 Correct the README statement about staging branches, and verify it against the live GitHub environment settings
- [ ] 1.2 Correct any other setup or deployment statement that disagrees with the workflows, and verify each command and variable name

## 2. Final architecture

- [ ] 2.1 List which of the other eight changes have shipped, and verify the list against `openspec list` and `main`
- [ ] 2.2 Update the layout, stack and rules in `AGENTS.md` for shipped work only, and verify every path, package and command exists
- [ ] 2.3 Remove repeated or conflicting rules from the README, `CLAUDE.md` and `openspec/config.yaml`, and verify each rule has one owner

## 3. Recovery

- [ ] 3.1 Document recovery from a failed migration, a bad release and an uncertain notification, and verify the steps with local databases or on staging
- [ ] 3.2 Document required permissions and variable names without values, and verify that the diff contains no secret or customer data

## 4. Integration

- [ ] 4.1 Run `openspec validate --all --strict` and `pnpm check`, and verify both pass
