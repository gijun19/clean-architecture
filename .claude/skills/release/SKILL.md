---
name: release
description: The Changesets release flow for this repo. Maintainer only - use when the maintainer explicitly asks to prepare or cut a release; never start it on your own.
disable-model-invocation: true
---

# Release

Publishing is the maintainer's call. An agent prepares the release and stops before `pnpm release`; the publish hook blocks that command for agents, and it is not to be worked around.

## Before the first publish (current state)

Both packages are at an unpublished `0.1.0`. API changes are folded into the existing `0.1.0` entry of each `CHANGELOG.md` by hand, with no changeset. Before the first publish, confirm with the maintainer:

- they own the `@gijun19` npm scope and are logged in (`npm whoami`);
- the package READMEs and `0.1.0` changelog entries describe what is being shipped.

## After the first publish

1. Every change that affects adopters has a changeset: a file `.changeset/<short-name>.md`, written by hand (the `pnpm changeset` prompt hangs in a non-interactive shell):

   ```md
   ---
   "@gijun19/ca-core": patch
   ---

   Fix `ValueObject.equals` for nested dates.
   ```

   While a package is at `0.y.z`: breaking changes are `minor`, everything else is `patch`. From `1.0.0`: `major` for breaking, `minor` for additions, `patch` for fixes.

2. `pnpm version-packages` consumes the changesets and writes versions and changelogs. Read the generated changelogs: with two packages, check each entry landed in the right one.
3. `pnpm check`.
4. Commit as `chore(release): version packages`.
5. Stop. Report the versions and changelog entries to the maintainer, who runs `pnpm release` (it re-runs the checks and refuses while changesets are pending) and pushes the tags.
