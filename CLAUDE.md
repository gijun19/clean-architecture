@AGENTS.md

# Claude Code notes

- `AGENTS.md` is the source of truth for every tool. This file only imports it and adds Claude-specific notes. Do not duplicate content here.
- Every directory that has an `AGENTS.md` has a one-line `CLAUDE.md` next to it containing `@AGENTS.md`, so Claude Code loads the same scoped instructions other agents read. The exception is `.claude/AGENTS.md`: a `CLAUDE.md` there would load in every session, so read that file when the task is about hooks, skills or settings.
- A session starts with the Now section of `_work/STATUS.md`, the time and where this checkout stands already in context (a SessionStart hook). Read the rest of `_work/STATUS.md` when the task needs Next, Blocked or Known gaps, and `_work/LOG.md` only when the history matters, from the end.
- One task, one session: when a task is done, say so and suggest `/wrap`, then `/clear`, before taking the next one.
- The hooks already format, lint, typecheck and test (`.claude/AGENTS.md`). Do not repeat those steps by hand after each edit; do run `pnpm check` before a commit, because the hooks skip the build and the coverage gate.
- A hook that exits with an error is feedback to act on, not something to retry around.
