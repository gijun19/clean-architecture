@AGENTS.md

## Claude Code

- Project skills live in `.claude/skills/`; invoke them with the Skill tool or `/<name>`.
- The hooks described under "Agent setup" already format, lint, typecheck and test. Do not repeat those steps by hand after each edit; do run `pnpm check` before a commit, because the hooks skip the build and the coverage gate.
- A hook that exits with an error is feedback to act on, not something to retry around.
