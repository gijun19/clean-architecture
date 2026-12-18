# clean-architecture

A TypeScript library of DDD / Clean Architecture building blocks (entities, value objects, results, use cases, repository and mapper contracts) for unopinionated Node backends such as Express. The library must stay framework-agnostic: no Express, ORM, or DI-container imports in `ca-core`.

The project was started in late 2020, left dormant, and is being revived as a portfolio-quality open-source library. Judge changes by that bar: a small, correct, well-typed, well-tested, well-documented public API matters more than feature count.

## Layout

pnpm workspace monorepo (`pnpm-workspace.yaml`), one lockfile at the root.

- `packages/ca-core` — the library (`@gimli01/ca-core`). Source in `src/`, bundled by tsdown to `dist/` (gitignored) as ESM only, with type declarations. Do not add a CJS build: two copies of the classes in one process break `instanceof` checks such as `Entity.equals`. CommonJS consumers use `require()` of ESM, which Node 22.12+ supports. Zero runtime dependencies; keep it that way.
  - `domain/` — `Entity`, `UniqueEntityId`, `ValueObj`, `WatchedList`
  - `logic/` — `Result`, `Either`/`left`/`right`, `UseCaseError`, `AppError`
  - `infra/` — `BaseRepo`, `BaseMapper` (abstract contracts only)
  - `interfaces/` — `BaseController`
  - `@types/UseCase.ts` — the `UseCase` interface
  - `util/shallowEqual.ts`
  - `src/index.ts` — the entire public API; anything not exported here is not public
- `packages/eslint-config` — shareable ESLint flat config (`@gimli01/eslint-config`). Plain ESM JavaScript, no build step. The root `eslint.config.js` consumes it through the workspace.
- `tsconfig.base.json` — shared compiler options; each package extends it.
- `.github/workflows/ci.yml` — build, typecheck, lint, format check, test on Node 22, 24, and 26.
- `docs/pull_request_template.md`

## Commands

Node 26 LTS (`.nvmrc`), pnpm 12 (pinned in `packageManager`). Commitizen 6 needs Node 22.23.5+, 24.22.3+, or 26.13.1+; on an older patch release pnpm reports an engine mismatch (`pnpm audit engines`).

pnpm 12 enforces supply-chain policies on install. The one that bites is `minimumReleaseAge`: a lockfile entry published within the last day is rejected. Do not relax the policy. If an install fails on it after adding or updating a dependency, delete `pnpm-lock.yaml` and run `pnpm install` so resolution picks versions old enough to pass, or wait a day. Note that `pnpm clean` runs this repo's `clean` script, not pnpm's built-in lockfile cleaner.

Packages must be granted capabilities in `pnpm-workspace.yaml` under `permissions`. `tsdown` is denied its optional `skills` capability; nothing here needs it.

```sh
pnpm install
pnpm build          # tsdown in ca-core
pnpm typecheck      # tsc --noEmit per package
pnpm lint           # eslint . (does not fix; use pnpm lint:fix)
pnpm format:check   # prettier; pnpm format to write
pnpm test           # vitest run; pnpm test:watch for watch mode
pnpm check          # all of the above, same as CI
```

Run one test file with `pnpm vitest run packages/ca-core/src/index.test.ts`. Tests live next to the source as `*.test.ts`. The only test so far is a smoke test of the public exports.

After changing `ca-core`'s `package.json` exports or build config, validate the published shape from `packages/ca-core` with `pnpm dlx publint` and `pnpm dlx @arethetypeswrong/cli --pack .`. The attw "CJS resolves to ESM" warning is expected for an ESM-only package.

`pnpm commit` (Commitizen), `pnpm changeset`, and `changeset init` are interactive prompts and will hang in a non-interactive shell. Write commit messages and `.changeset/*.md` files directly instead.

## Conventions

- Commits follow the Commitizen / Conventional Commits format: `type(scope): subject`, for example `feat(ca-core): add Either exports`. `pnpm commit` gives the guided prompt (Commitizen with `cz-conventional-changelog`); the husky `commit-msg` hook checks every message with commitlint (`commitlint.config.js`).
- The husky `pre-commit` hook runs `pnpm lint && pnpm format:check`.
- Versioning is strict [Semantic Versioning](https://semver.org), managed by Changesets rather than commit messages. A change to a published package needs a `.changeset/*.md` file naming the bump: `patch` for fixes, `minor` for backwards-compatible additions, `major` for breaking changes. While a package is at `0.y.z`, breaking changes bump `minor` and everything else bumps `patch`. Never hand-edit `CHANGELOG.md` or package versions.
- Version history starts at `0.1.0`. The Lerna-era `1.0.0-alpha.*` (`ca-core`) and `0.2.0-alpha.0` (`eslint-config`) releases and their git tags are abandoned; ignore them.
- Prettier (`.prettierrc`): double quotes, 2 spaces, `es5` trailing commas, always-parens arrows. Formatting is Prettier's job; ESLint only reports code problems.
- TypeScript 6, `strict`, `noUncheckedIndexedAccess`, `verbatimModuleSyntax` (use `import type` / `export type` for types). TypeScript is held at 6.0 because `typescript-eslint` does not support 7 yet.
- `any` is a lint warning; avoid adding new ones in public signatures.
- Publishing to npm is the maintainer's call. Do not publish or bump versions. `pnpm release` refuses to run while unconsumed changesets exist, so that a package is never published at its placeholder version.

## Known state as of the revival (Dec 2026)

Delete entries as they are fixed.

Correctness bugs in `ca-core`:

- `Result` uses truthiness checks, so `Result.ok(0)`, `ok("")`, and `ok(false)` lose their value. It also uses one type parameter for both value and error.
- `WatchedList` assigns the same array to `currentItems` and `initial`, so `add()` mutates the "initial" snapshot.
- `ValueObj` freezes the caller's props object in place, and only shallowly.

API problems:

- `Domain`, `Infra`, `Interfaces` are exported as plain object constants, so `Domain.Entity<T>` cannot be used in a type position.
- `Either`, `left`, `right` exist in `logic/Result.ts` but are not exported from `index.ts`.
- `BaseRepo`, `BaseMapper`, `BaseController` declare their abstract methods `protected`, so callers cannot invoke them.
- `packages/ca-core/README.md` documents imports (`App`, `Logic`, `util`) that do not exist.

Packaging and hygiene:

- No LICENSE file; `ca-core` says ISC while `eslint-config` says MIT.
- npm scope and URLs say `gimli01`, but the git remote is `gijun19/clean-architecture`. `package.json` author fields carry an old work email.
- The abandoned `1.0.0-alpha.*` releases of `ca-core` are still on npm and sort above `0.x`. They should be deprecated on npm when `0.1.0` is published.
