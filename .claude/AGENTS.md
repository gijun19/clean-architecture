# .claude/

How coding agents are set up in this repo. Hooks in `settings.json` run for Claude Code; other agents should do the same steps by hand.

## Hooks (`hooks/`)

| Script               | When                                         | What it does                                                                                                          |
| -------------------- | -------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `session-start.sh`   | A session starts or is cleared               | Puts the time, the checkout's state and the Now section of `_work/STATUS.md` into context, so no tool call is needed. |
| `now.sh`             | Every prompt                                 | Adds the current day and time.                                                                                        |
| `format-and-lint.sh` | After a file edit                            | Prettier on the file, then ESLint if it is JS or TS. Lint errors come straight back.                                  |
| `status-size.sh`     | After a change to `_work/STATUS.md`          | Says so when the file is over its 6 KB limit.                                                                         |
| `verify-on-stop.sh`  | Before a turn ends, with uncommitted changes | `pnpm typecheck` and `pnpm test`. Not the build or the coverage gate: run `pnpm check` before committing.             |
| `block-publish.sh`   | Before a shell command                       | Refuses any command containing `npm publish`, `changeset publish` or `pnpm release`, even as text in a heredoc.       |

Do not work around `block-publish.sh` to publish. To write those words into a file, use a file-editing tool.

`statusline.sh` shows the context in use, the session cost and the branch; it turns yellow at 150K tokens and red at 300K.

## Skills (`skills/`)

- `add-building-block` — adding or changing a public building block or entry.
- `sync-readme-guide` — keeping README code in step with the tested example.
- `release` — the Changesets release flow. Maintainer only.
- `wrap` — ends a session: updates `_work/STATUS.md`, adds the `_work/LOG.md` entry, commits. Maintainer only.

## Keeping sessions cheap

Every call re-reads the whole conversation, so a long session pays for its history on every step.

- One task, one session. When a task is done, say so and suggest `/wrap`, then `/clear`.
- The next session starts from `_work/STATUS.md`, not from the conversation. Anything it will need goes there or in a file it links to.
- Read only as far down the map in the root `AGENTS.md` as the task needs. Read `_work/LOG.md` from the end, and only when the history matters.
- Prefer a script that prints a short answer over reading large files into context.
- Personal settings, including which plugins and connectors are switched off for this repo, belong in `.claude/settings.local.json`, which is gitignored.
