---
name: wrap
description: End the session so /clear loses nothing - update _work/STATUS.md, add the _work/LOG.md entry, commit.
argument-hint: "[what is left, in a few words; add 'push' to push]"
disable-model-invocation: true
allowed-tools: Bash("${CLAUDE_SKILL_DIR}/where.sh" *)
---

# Wrap up this session

The maintainer is ending this session and will `/clear` next. The next session starts from `_work/STATUS.md`, not from this conversation, so whatever it needs goes into the files now. The rules for both files are in `_work/AGENTS.md`; follow them, they are not repeated here.

What is left, in the maintainer's words (may be empty): $ARGUMENTS

## Where this session stands

!`"${CLAUDE_SKILL_DIR}/where.sh" "${CLAUDE_PROJECT_DIR}"`

## Steps

1. **Never work on a stale branch.** If the line above says this branch is behind `origin/main`, run `git merge --ff-only origin/main` first. If that fails, stop, say why, and edit nothing.
2. **STATUS.md.** Date the Now heading today and make it say what is true after this session; delete what is done; touch Next, Blocked or Known gaps only where this session changed them. Under 6 KB by `wc -c`: if over, move detail to `LOG.md`, never cut a current fact.
3. **LOG.md.** Append one entry at the end in the form `_work/AGENTS.md` gives, with the maintainer's ask in their own words. What is left goes last: the note above, or what you know. Never edit an earlier entry.
4. **Commit, if there is anything to commit.** `STATUS.md` and `LOG.md` are gitignored and are never committed. For code and docs this session changed: run `pnpm check` first and do not commit if it fails; stage the files by name, never `git add -A` or `.`; check `git diff --cached --name-only` for anything that holds a secret. Files from other work stay uncommitted and are named in the reply. Follow every standing instruction the maintainer has given about commits, including their dates.
5. **Push only if asked.** Push when the note above says `push`, or when the maintainer asked for it earlier in this session. Otherwise leave the commits local and say how many are unpushed.
6. **Nothing else.** No new work, no version bumps, no publishing.

## Reply

At most five lines: the commit (or that there was nothing to commit), whether it was pushed, STATUS's size, anything left uncommitted, then `Safe to /clear.` and the one sentence the next session should start from.
