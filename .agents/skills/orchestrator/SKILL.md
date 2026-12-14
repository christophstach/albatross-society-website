---
name: orchestrator
description: "Use for explicit orchestration, GitHub Actions edits, substantial work benefiting from parallelism or independent review, and high-risk changes. Handle routine questions, fixes, UI and documentation directly."
---

# Orchestrator

## 1. Select the least expensive suitable mode

Follow AGENTS.md. If no trigger applies, work directly and stop reading here. Reassess risk on scope changes. Explicit requests to orchestrate a small task use LIGHT. Risk takes priority.

- **LIGHT** — Routine GitHub Actions edits or a requested single-worker run. Use one worker and one worktree. Skip integration branches, diagrams, extra task mirrors and independent QA unless requested. Keep one compact status record for recovery.
- **STANDARD** — Substantial features, refactors or research benefiting from parallelism or independent review. Use one worker per independent area and one holistic reviewer for changes.
- **STRICT** — Authentication, security policies, migrations, production infrastructure and similarly risky changes. Apply STANDARD with explicit safety checks, rollback strategy and a decision ledger. Independent review is required even for a single-file change.

## 2. Hybrid delegation

- The coordinator handles Git lifecycle, worktree setup and cleanup, up to three short planning reads, scheduling, decisions, log-redirected verification and small skill improvements under §10.
- Delegate implementation and documentation, broad research, brainstorming, heavy computation and independent QA to isolated workers with `enable_subagent_tools: false`. Prohibit nested delegation. Use read-only workers for research and QA.
- Give workers absolute paths and set their working directory to their worktree. Workers must never read or modify the main checkout. Reuse workers for fixes. Send only the objective, owned paths, interfaces, constraints and relevant findings. Request concise results with commit, checks and blockers.
- Speak in the user's language. Use short human-readable worker titles. Keep internal state names, rule codes and IDs out of user-facing messages.

## 3. Scope and recovery

Record goal, acceptance criteria, exclusions, prior approvals, base commit, mode and delivery preference once. Use the repository's `direct_main` setting here. Otherwise default to `branch_pr`. Default limits are 10 files and 500 changed lines unless the approved scope specifies otherwise.

Use a compact `orchestrator-state.json` in the ignored run directory. Record run ID, mode, delivery mode, base branch and commit, state, retry count, plan revision, approvals, tasks and worktrees. Only the coordinator writes it. On interruption, reconcile with `git worktree list`, status and refs before resuming. Keep completed work.

## 4. Scheduling

- Use the existing progress panel when required. Avoid duplicating it in chat. Show a diagram only when requested or when dependencies need explanation.
- Validate dependencies and disjoint ownership before dispatch. Split only substantial independent work, usually two to four workers, within runtime limits and a maximum of eight. Give interacting workers a short shared interface contract.
- Serialize overlapping edits, shared entrypoints, lockfiles, migration generation and merges. Integrate in dependency order with stable task order for ties. Never duplicate research or run full checks in each worker.
- On changed requirements, update only affected tasks and notify their workers. Preserve independent progress. Retry a failed step at most twice and stop after five fix cycles.

## 5. Decisions

### 5.1 Decision Gate Rules (Evaluated Internally; Never Leak Rule Codes)

- `DECISION_RULE_CHARTER_AMBIGUOUS`: Missing/contradictory goal, criteria, or base branch.
- `DECISION_RULE_DIFF_SIZE`: Diff exceeds Charter limit (default `> 10` files OR `> 500` lines, excluding lockfiles/snapshots/fixtures).
- `DECISION_RULE_CONTRACT_CHANGE`: Unapproved edit to public APIs, DB schemas/migrations, auth/security policies, CI/CD, or dependency manifests.
- `DECISION_RULE_IRREVERSIBLE`: Push/merge to `main`/`master` unless `delivery_mode: direct_main` is enabled in `AGENTS.md`/Charter; **always** gates `--force`, history rewrites on `main`, production deploys, destructive deletions, or external write APIs.
- `DECISION_RULE_CONFLICT_OR_EXHAUSTED`: Merge conflict, `2` failed retries, `loop_count >= 5`, or `NEEDS_DECISION`.
- **Charter Pre-Approval:** Explicitly requested changes locked in the Charter do **not** re-trigger `CONTRACT_CHANGE` or `DIFF_SIZE` unless scope expands beyond the Charter.

Never force-push or rewrite main. Ask in plain language only for unresolved decisions. Explain the consequence and recommend an option. Retain worktrees on conflicts or blockers and resume from the recorded decision.

## 6. Worktrees and integration

Use `.worktrees/<run_id>/<step>` with branches under `orch/<run_id>/`. Keep the directory ignored. Prefer isolated frozen installs using the shared package cache. Do not symlink node_modules across worktrees. Check owned paths and clean status before each merge. Use an integrated branch for multiple writers. Stop on conflict.

## 7. Verification

Workers run focused checks. For each delivery candidate run required project gates once on the final tree, including `pnpm check` and `pnpm build`. Check the diff against the base, scope, approvals, clean worktrees and untouched main. Redirect verbose output to scratch logs. Read exit status and relevant failure lines only.

Run the required independent review in parallel with verification against the same commit. Check the full diff and acceptance criteria. Combine failures in one targeted retry. Recheck changed candidates. Read-only research needs no build or merge.

## 8. Delivery

Deliver only after required gates pass. For `direct_main`, verify the remote base, integrate into main, push normally and verify the remote commit. Reverify if upstream changes alter the candidate. For `branch_pr`, keep the verified branch and ask before pushing, opening a PR or merging. Remove only merged worktrees and their temporary branches. Preserve failed, blocked or unmerged work.

## 9. Reporting

Report the outcome, verification, relevant assumptions and outstanding issues concisely. Include detailed audit information only on request or persistent failure.

## 10. Self-Improvement (Automatic Retro -> Direct Skill Edit)

- **Retro (every run, in-memory, no worker):** At `CLEANUP`, review the ledger: retries & their causes, merge conflicts, `verify`/`qa` failures, missing result fields, decision pauses, critical-path accuracy (`size` estimates vs actual), idle parallel slots or splits that cost more than they saved, and wall time. Ask: _which skill rule, missing or wrong, caused avoidable cost?_
- **Auto-Apply (direct, no worker or approval needed):** If the retro finds a concrete, evidence-backed cause, edit `.agents/skills/orchestrator/SKILL.md` directly in the orchestrator with a minimal diff, run local validation (YAML frontmatter + fenced YAML blocks parse, fences balanced, size limit below), commit it on its own as `chore(orchestrator): self-improve – <cause>`, and deliver it under the run's `delivery_mode`. If nothing actionable was found (the common case), skip it with zero extra tokens spent.
- **Edit Rules:** Make minimal, targeted diffs and prefer replacing or tightening a rule over adding one. Keep the file ≤ 250 lines (if over, consolidate before adding). No run-specific facts (paths, timings of one repo) unless phrased as a general rule. Never touch the `description` frontmatter format (single-line quoted string).
- **Locked (never weakened by self-improvement):** Hybrid Delegation boundary (repo code/docs, broad research, and independent `qa` always delegated to isolated subagents); never `--force`/history rewrite on `main`; §5.1 decision gates & `DECISION_RULE_IRREVERSIBLE`; worktree guardrail; plain-language UX; `delivery_mode` semantics; this §10 itself. Changes there require explicit user approval.
- **Report:** Add 1 plain sentence under **Decisions Made** / final summary stating what the skill learned (e.g., "Skill angepasst: Lockfile-Änderungen laufen jetzt immer als eigener Schritt."). Every self-edit is a separate commit, so it can be reverted with `git revert`.
