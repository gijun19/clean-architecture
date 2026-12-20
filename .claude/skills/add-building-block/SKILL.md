---
name: add-building-block
description: Add, rename or reshape a public building block in ca-core (a class, interface or helper that adopters import), or add a new subpath entry. Use before writing the code, so the piece lands in the right entry with tests, docs and changelog.
---

# Add a building block

## 1. Decide where it goes

Apply the scope rule from `AGENTS.md`:

1. Could an adopter model one aggregate and one use case without it? If not, it is **core** and is exported from `packages/ca-core/src/index.ts`.
2. Otherwise it is **optional**: it goes in an existing subpath entry, or a new one if none fits.
3. If it needs a runtime dependency, it does not belong in `ca-core`. Stop and ask the maintainer. (Framework glue that imports the framework for types only can be a subpath; see the scope rule.)
4. If it is on the out-of-scope list (DI container, CQRS buses, specification, unit of work, pagination), stop and ask the maintainer.

Check "Design decisions to preserve" in `packages/ca-core/AGENTS.md` before changing an existing block.

## 2. Write it

- Source goes in the folder of its layer: `domain/`, `application/`, or the subpath's own folder. Inner layers never import outer ones; the lint rules enforce this.
- Erasable TypeScript only: no parameter properties, enums or namespaces.
- Use an interface when there is no behaviour to inherit, a class otherwise.
- Use `import type` / `export type` for types.

## 3. Test it

- One `*.test.ts` next to the source. Coverage must stay at 100% for statements, branches, functions and lines.
- Assert type-level behaviour with `expectTypeOf` or `@ts-expect-error`; only `pnpm typecheck` enforces these.
- Prefer restructuring unreachable code over a coverage-ignore comment.

## 4. Export it

- Existing entry: add the export to that entry's `index.ts` and to the pinned list in `packages/ca-core/src/index.test.ts`.
- New entry, four edits: `entry` in `packages/ca-core/tsdown.config.ts`, `exports` in `packages/ca-core/package.json`, a new block in `src/index.test.ts`, and the `layers()` list in the root `eslint.config.js`.
- After changing `exports` or the build config, from `packages/ca-core` run `pnpm dlx publint` and `pnpm dlx @arethetypeswrong/cli --pack .`. The two expected attw results are listed in `packages/ca-core/AGENTS.md`.

## 5. Document it

- Add it to the building-blocks lists in the root `README.md` and the reference in `packages/ca-core/README.md`.
- If the change touches code shown in a README, follow the `sync-readme-guide` skill.
- Changelog: while `0.1.0` is unpublished, edit the `0.1.0` entry in `packages/ca-core/CHANGELOG.md` directly. After the first publish, write a `.changeset/*.md` file by hand instead (the `pnpm changeset` prompt hangs in a non-interactive shell).
- Update `packages/ca-core/AGENTS.md` if the entries or a design decision changed.

## 6. Verify

Run `pnpm check`. It must pass before committing.
