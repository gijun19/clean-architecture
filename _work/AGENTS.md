# \_work/

Where the work stands, so any session, human or agent, can pick up where the last one stopped. `STATUS.md` and `LOG.md` are gitignored: they are working notes for this checkout, not part of the published repo.

## Files

| File        | Holds                                                                                          | Update when                                                     |
| ----------- | ---------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| `STATUS.md` | What is true now: Now, Next, Blocked on the maintainer, Known gaps. Under 6 KB                 | End of every session: replace what changed, delete what is done |
| `LOG.md`    | What each session did, one entry each, oldest first. Append-only; read on demand, from the end | End of every session                                            |

## Conventions

- `STATUS.md` says only what is true now, one line per fact, with a link for detail. Replace lines; do not append. When something is done, delete it there and say so in the session's `LOG.md` entry.
- Check `wc -c _work/STATUS.md` before finishing: over 6,144 bytes, move detail to `LOG.md` or a directory `AGENTS.md` rather than cut a current fact.
- A `LOG.md` entry is one list item of about 1.5 KB or less, added at the end, starting `- **YYYY-MM-DD: title**`: what the maintainer asked (their words), what changed, what was checked, what is left. Never edit an earlier entry.
- Dates only, no clock times, in both files.
- No reference material here. How the library works goes in the directory `AGENTS.md` files and the READMEs.
- A design choice a later session could not guess goes in "Design decisions to preserve" in `packages/ca-core/AGENTS.md`, not here.
