# clean-architecture

A TypeScript library of DDD / Clean Architecture building blocks (entities, value objects, results, use cases, repository and mapper contracts) for unopinionated Node backends such as Express. The library must stay framework-agnostic: no Express, ORM, or DI-container imports in `ca-core`.

The project was started in late 2020, left dormant, and is being revived as a portfolio-quality open-source library. Judge changes by that bar: a small, correct, well-typed, well-tested, well-documented public API matters more than feature count.

## Layout

pnpm workspace monorepo (`pnpm-workspace.yaml`), one lockfile at the root.

- `packages/ca-core` — the library (`@gijun19/ca-core`). Source in `src/`, bundled by tsdown to `dist/` (gitignored) as ESM only, with type declarations. Do not add a CJS build: two copies of the classes in one process break `instanceof` checks such as `Entity.equals`. CommonJS consumers use `require()` of ESM, which Node 22.12+ supports. Zero runtime dependencies; keep it that way.
  - `domain/` — `Entity`, `UniqueEntityId`, `ValueObj`, `WatchedList`
  - `logic/` — `Result`, `Either`/`left`/`right`, `UseCaseError`, `AppError`
  - `infra/` — `BaseRepo`, `BaseMapper` (abstract contracts only)
  - `interfaces/` — `BaseController`
  - `@types/UseCase.ts` — the `UseCase` interface
  - `util/shallowEqual.ts`
  - `src/index.ts` — the entire public API; anything not exported here is not public. Every building block is a flat named export. `Domain`, `Infra` and `Interfaces` group the same classes as plain objects, which work as values but not as type names.
- `packages/eslint-config` — shareable ESLint flat config (`@gijun19/eslint-config`). Plain ESM JavaScript, no build step. The root `eslint.config.js` consumes it through the workspace.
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
pnpm test:coverage  # tests with v8 coverage; fails below 100%
pnpm check          # build, typecheck, lint, format check, test:coverage; same as CI
```

Run one test file with `pnpm vitest run packages/ca-core/src/logic/Result.test.ts`. Tests live next to the source as `*.test.ts`, one file per building block. Coverage thresholds are 100% for statements, branches, functions and lines (`vitest.config.ts`); new code needs tests to keep `pnpm check` green. Type-level behaviour is asserted with `expectTypeOf`, which is only enforced by `pnpm typecheck`, not by `vitest run`.

After changing `ca-core`'s `package.json` exports or build config, validate the published shape from `packages/ca-core` with `pnpm dlx publint` and `pnpm dlx @arethetypeswrong/cli --pack .`. The attw "CJS resolves to ESM" warning is expected for an ESM-only package.

`pnpm commit` (Commitizen), `pnpm changeset`, and `changeset init` are interactive prompts and will hang in a non-interactive shell. Write commit messages and `.changeset/*.md` files directly instead.

## Conventions

- Commits follow the Commitizen / Conventional Commits format: `type(scope): subject`, for example `feat(ca-core): add Either exports`. `pnpm commit` gives the guided prompt (Commitizen with `cz-conventional-changelog`); the husky `commit-msg` hook checks every message with commitlint (`commitlint.config.js`).
- The husky `pre-commit` hook runs `pnpm lint && pnpm format:check`.
- Versioning is strict [Semantic Versioning](https://semver.org), managed by Changesets rather than commit messages. A change to a published package needs a `.changeset/*.md` file naming the bump: `patch` for fixes, `minor` for backwards-compatible additions, `major` for breaking changes. While a package is at `0.y.z`, breaking changes bump `minor` and everything else bumps `patch`. Never hand-edit `CHANGELOG.md` or package versions.
- Both packages are at `0.1.0`, the first release under the `@gijun19` scope; it has not been published to npm. The Lerna-era releases under the old `@gimli01` scope (`ca-core` `1.0.0-alpha.*`, `eslint-config` `0.2.0-alpha.0`) and their git tags are abandoned; ignore them.
- Prettier (`.prettierrc`): double quotes, 2 spaces, `es5` trailing commas, always-parens arrows. Formatting is Prettier's job; ESLint only reports code problems.
- TypeScript 6, `strict`, `noUncheckedIndexedAccess`, `verbatimModuleSyntax` (use `import type` / `export type` for types). TypeScript is held at 6.0 because `typescript-eslint` does not support 7 yet.
- `any` is a lint warning; avoid adding new ones in public signatures.
- Publishing to npm is the maintainer's call. Do not publish or bump versions. `pnpm version-packages` (`changeset version`) consumes pending changesets and writes versions and changelogs; `pnpm release` publishes, and refuses to run while unconsumed changesets exist.

## Design decisions to preserve

- `Result<T, E = string>` has separate value and error types. `ok` returns `Result<U, never>` and `fail` returns `Result<never, E>` so that both are assignable to one declared return type. Presence is tested against `undefined`, never truthiness.
- `Entity.equals` and `ValueObj.equals` require the same concrete class (`constructor` identity), not just a matching id or props.
- `ValueObj` freezes a copy of its props, not the caller's object. Equality is one level deep: primitives by value, `Date` by timestamp, nested `ValueObj` by `equals`, everything else by reference.
- `WatchedList` copies its initial items, and only reports an item as removed if it was in the initial set.
- `Left` and `Right` carry a `kind` discriminant; without it `isLeft()` / `isRight()` narrowing collapses to `never` when the two type arguments are compatible.
- Abstract methods on `BaseRepo`, `BaseMapper` and `BaseController` are `public`, so the base types work as dependency-inversion ports.

## README examples

The "registering a user" guide in `packages/ca-core/README.md` is duplicated as an executable test in `packages/ca-core/src/examples/register-user.test.ts`. Change the two together. The short example in the root `README.md` and the `WatchedList` snippet are not covered by that test; re-verify them by hand when the API changes. Avoid TypeScript parameter properties in examples; Node's type stripping rejects them.

## Known state

Delete entries as they are fixed.

- `0.1.0` is unpublished. Whether the `@gijun19` npm scope is available to the maintainer is unconfirmed.
- No automated release workflow.
- `main` requires one approving review, which a solo maintainer cannot give; merges have used the admin bypass.
