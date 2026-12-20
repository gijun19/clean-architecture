# clean-architecture

A TypeScript library of DDD / Clean Architecture building blocks (entities, value objects, results, use cases, repository and mapper contracts) for unopinionated Node backends such as Express.

The project was started in late 2020, left dormant, and is being revived as a portfolio-quality open-source library. Judge changes by that bar: a small, correct, well-typed, well-tested, well-documented public API matters more than feature count.

## Where to look

Read down this list only as far as the task needs.

| Need                                                                   | File                                 |
| ---------------------------------------------------------------------- | ------------------------------------ |
| What is true now, what is next, known gaps                             | `_work/STATUS.md`                    |
| What each session did (on demand, from the end)                        | `_work/LOG.md`                       |
| The library: entries, design decisions, README examples, package shape | `packages/ca-core/AGENTS.md`         |
| The lint config and `layers()`                                         | `packages/eslint-config/AGENTS.md`   |
| The example Express service                                            | `examples/user-service/AGENTS.md`    |
| Hooks, skills and how sessions are run                                 | `.claude/AGENTS.md`                  |
| Adding or changing a building block, step by step                      | `.claude/skills/add-building-block/` |
| Keeping README code in step with tested code                           | `.claude/skills/sync-readme-guide/`  |
| The release flow (maintainer only)                                     | `.claude/skills/release/`            |

## Layout

pnpm workspace monorepo (`pnpm-workspace.yaml`), one lockfile at the root.

- `packages/ca-core` — the library, `@gijun19/ca-core`. ESM only, zero runtime dependencies.
- `packages/eslint-config` — `@gijun19/eslint-config`, plain ESM JavaScript, no build step.
- `examples/user-service` — a private, runnable Express app built on the library.
- `tsconfig.base.json` — shared compiler options; each package extends it.
- `.github/workflows/ci.yml` — build, typecheck, lint, format check, test on Node 22, 24 and 26.

## Commands

Node 26 LTS (`.nvmrc`), pnpm 12 (pinned in `packageManager`).

```sh
pnpm install
pnpm build          # tsdown in ca-core
pnpm typecheck      # tsc --noEmit per package
pnpm lint           # eslint . (does not fix; use pnpm lint:fix)
pnpm format:check   # prettier; pnpm format to write
pnpm test           # vitest run; pnpm test:watch for watch mode
pnpm test:coverage  # tests with v8 coverage; fails below 100%
pnpm check          # build, typecheck, lint, format check, test:coverage; same as CI
```

- Run one test file with `pnpm vitest run <path>`. Tests live next to the source as `*.test.ts`.
- Coverage thresholds are 100% for `packages/` (`vitest.config.ts`); new code needs tests to keep `pnpm check` green.
- Type-level assertions (`expectTypeOf`, `@ts-expect-error`) are enforced only by `pnpm typecheck`.
- `pnpm commit`, `pnpm changeset` and `changeset init` are interactive and hang in a non-interactive shell. Write commit messages and `.changeset/*.md` files directly.
- pnpm 12 rejects a lockfile entry published within the last day (`minimumReleaseAge`). Do not relax the policy: delete `pnpm-lock.yaml` and run `pnpm install`, or wait a day. `pnpm clean` runs this repo's `clean` script, not pnpm's lockfile cleaner.
- Packages are granted capabilities in `pnpm-workspace.yaml` under `permissions`; `tsdown` is denied `skills`.
- Commitizen 6 needs Node 22.23.5+, 24.22.3+ or 26.13.1+; an older patch release shows as an engine mismatch.

## Conventions

- Commits follow Conventional Commits: `type(scope): subject`. The husky `commit-msg` hook checks every message with commitlint; `pre-commit` runs `pnpm lint && pnpm format:check`.
- Versioning is strict [Semantic Versioning](https://semver.org), managed by Changesets. While a package is at `0.y.z`, breaking changes bump `minor` and everything else bumps `patch`.
- Both packages are at an unpublished `0.1.0`. Until the first publish, API changes are folded into the `0.1.0` entry of each `CHANGELOG.md` by hand, with no changeset; afterwards every change needs a changeset and changelogs are never hand-edited. The Lerna-era `@gimli01` releases and their git tags are abandoned; ignore them.
- Publishing to npm is the maintainer's call. Do not publish or bump versions.
- Prettier formats (`.prettierrc`); ESLint only reports code problems.
- TypeScript 6, `strict`, `noUncheckedIndexedAccess`, `verbatimModuleSyntax` (use `import type` / `export type`). Held at 6.0 until `typescript-eslint` supports 7.
- Erasable TypeScript only (`erasableSyntaxOnly`): no parameter properties, enums or namespaces, so files run under Node's type stripping.
- `any` is a lint warning; do not add new ones in public signatures.

## Scope: bare bones versus optional

The test for the core entry is: could you model one aggregate and one use case without it? If not, it is core. Everything else is an opt-in subpath, so an adopter's import paths show how much of the library they use. A piece that needs a third-party runtime dependency must be a separate package, never part of `ca-core`. Framework glue may live in `ca-core` as its own subpath only if it imports the framework for types alone (as `express/` does), declares it as an optional peer dependency, and nothing else in the library imports that subpath.

Deliberately out of scope: a DI container, CQRS command/query buses, the specification pattern, unit of work, pagination helpers. Do not add them without the maintainer asking.

Nothing in the API is frozen. `0.1.0` is unpublished, and the maintainer has said names and shapes can all change, so prefer the better design over compatibility.

## How the instructions are organized

Instructions are layered so an agent loads only what its task needs.

- **Root `AGENTS.md` (this file):** what the project is, the map, and rules true everywhere. Keep it under about 80 lines.
- **Directory `AGENTS.md`:** what that directory holds and its own rules. Each has a one-line `CLAUDE.md` beside it containing `@AGENTS.md`.
- **`_work/`:** where the work stands (`_work/AGENTS.md`).

Put a fact at the lowest level where it is true for everything beneath it. If two files would say the same thing, keep it in the higher one and link to it.
