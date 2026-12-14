@AGENTS.md

# Claude Code Operational Notes

`AGENTS.md` is the single source of truth for project architecture, delivery rules, coding standards, and quality gates. Follow all instructions imported above, plus these Claude Code-specific reminders:

- **Verification:** Before finishing any code or documentation task, run `pnpm check && pnpm build` (or `pnpm fmt:check` for docs-only edits inside an isolated worktree) and verify zero warnings or errors.
- **Worktree Isolation:** Keep `.worktrees/` untracked and ignored; never edit files outside your active worktree, and never stage `.worktrees/` or symlinked `node_modules`.
- **Formatter & Linter:** Always use `oxlint` (`pnpm lint` / `pnpm lint:fix`) and `oxfmt` (`pnpm fmt` / `pnpm fmt:check`). Do not introduce ESLint or Prettier configurations or dependencies.
