# Design

## Context

See proposal.md for motivation. `AGENTS.md` is the source of truth, `CLAUDE.md` imports it, and `openspec/config.yaml` refers to it. The README says staging deploys only from `main`, while GitHub allows any branch for manual staging previews.

## Goals / Non-Goals

**Goals:**

- Describe what is deployed, with one owner for each rule.

**Non-Goals:**

- Documenting plans as facts, changing approval rules or changing GitHub settings.

## Decisions

### Correct errors now and architecture when it ships

Correct the staging statement first, since it is already wrong. Each implementation change updates the documentation for its own behavior. This change then checks the whole set after the others are complete. Describing the API Worker earlier would mislead contributors.

### Keep each fact in one place

| Document               | Owns                                            |
| ---------------------- | ----------------------------------------------- |
| `AGENTS.md`            | Architecture, coding rules, tests and approvals |
| `README.md`            | Setup, deployment, environments and recovery    |
| `openspec/config.yaml` | Planning rules that refer to `AGENTS.md`        |
| `CLAUDE.md`            | Claude Code reminders                           |

Remove repeated text when it could diverge.

### Document recovery by situation

The README covers a failed migration, a bad Worker release and an uncertain notification. It names the variables and permissions required, never their values.

## Risks / Trade-offs

- [Documentation drifts again] → Each change carries its own documentation task, and this review checks commands, paths and live GitHub settings.
- [Other changes may be postponed] → Limit the review to what has shipped and leave the remaining parts in their own changes.

## Migration Plan

Documentation only. No deployment is required.
