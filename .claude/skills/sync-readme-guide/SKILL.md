---
name: sync-readme-guide
description: Keep the code in the READMEs identical to tested code. Use after changing the ca-core public API, the register-user example test, or any README code block.
---

# Sync README code with tested code

README code that does not compile is the fastest way to lose an adopter. Every block is either copied from a test or verified by hand with the steps below.

## The guide (covered by a test)

The seven code blocks of the "registering a user" guide in `packages/ca-core/README.md` are the same code as `packages/ca-core/src/examples/register-user.test.ts`.

1. Make the change in the test file first and get `pnpm vitest run packages/ca-core/src/examples` passing.
2. Copy each changed section into the matching README block.
3. In the README copy, replace relative imports with package imports: `../index` becomes `@gijun19/ca-core`, and a subpath such as `../events` becomes `@gijun19/ca-core/events`.
4. Leave out test scaffolding (`describe`, `it`, `expect`).
5. Compare the two side by side once more; the code must match line for line apart from imports.

## Loose snippets (not covered by a test)

`packages/ca-core/AGENTS.md`, under "README examples", lists the snippets no test covers. Re-verify each one whenever the API it uses changes:

1. `pnpm build`, so the package can import itself.
2. Put the snippet in a temporary file under `packages/ca-core/src/`, importing from `@gijun19/ca-core`, with the minimum extra declarations needed to make it self-contained.
3. Run `pnpm typecheck`, then `node` on the file.
4. Delete the temporary file and confirm `git status` no longer shows it.

## Finish

Run `pnpm format` (Prettier formats code blocks in Markdown), then `pnpm check`.
