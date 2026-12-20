# clean-architecture

Guidance for coding agents and human contributors. `CLAUDE.md` imports this file; keep shared rules here.

A TypeScript library of DDD / Clean Architecture building blocks (entities, value objects, results, use cases, repository and mapper contracts) for unopinionated Node backends such as Express. The library must stay framework-agnostic: no Express, ORM, or DI-container imports in `ca-core`, with one fenced-off exception, the optional `express/` entry.

The project was started in late 2020, left dormant, and is being revived as a portfolio-quality open-source library. Judge changes by that bar: a small, correct, well-typed, well-tested, well-documented public API matters more than feature count.

## Layout

pnpm workspace monorepo (`pnpm-workspace.yaml`), one lockfile at the root.

- `packages/ca-core` — the library (`@gijun19/ca-core`). Source in `src/`, bundled by tsdown to `dist/` (gitignored) as ESM only, with type declarations. Do not add a CJS build: two copies of the classes in one process break `instanceof` checks such as `Entity.equals`. CommonJS consumers use `require()` of ESM, which Node 22.12+ supports. Zero runtime dependencies; keep it that way. `express` and `@types/express` are optional peer dependencies, needed only by adopters who import `/express`.
  - `src/index.ts` — the core entry: `Id`, `Entity`, `ValueObject`, `AggregateRoot`, `DomainEvent`, `Repository` (in `domain/`) and `Result`/`Ok`/`Fail`, `Guard`, `UseCase`, `AppError` (in `application/`).
  - Optional entries, each a subpath export with its own `index.ts`: `events/` (`EventDispatcher`), `errors/` (common `AppError` subclasses), `watched-list/` (`WatchedList`), `adapters/` (`Mapper`, `Controller` interfaces), `express/` (`toHandler`, `errorHandler`, `errorResponse`, `statusFor`: glue for Express 5, importing Express for types only).
  - `examples/register-user.test.ts` — the README guide as an executable test.
  - Anything not exported from one of those six entry files is not public. `src/index.test.ts` pins the exports of every entry.
  - Adding an entry means four edits: `tsdown.config.ts` `entry`, `package.json` `exports`, `src/index.test.ts`, and the `layers()` list in the root `eslint.config.js`.
- `packages/eslint-config` — shareable ESLint flat config (`@gijun19/eslint-config`). Plain ESM JavaScript, no build step. `index.js` is the config; `layers.js` is the `layers()` helper that enforces the dependency rule, tested in `layers.test.js` through ESLint's Node API. The root `eslint.config.js` consumes both through the workspace and applies `layers()` to `ca-core`: `domain/` < `application/` < the optional entries, which may not import each other, < `express/`, which may import all of them. A new `ca-core` source folder must be added to that list.
- `examples/user-service` — a private workspace package: a runnable Express app built on `ca-core`, in `domain/`, `application/`, `infra/`, `http/` layers enforced by its own `eslint.config.js` (ESLint uses the config nearest to each file). It imports the built library, so `pnpm build` must have run before its typecheck or tests; `pnpm check` and CI build first. Relative imports there end in `.ts` because Node runs the sources directly (`pnpm --filter user-service-example start`). Its tests run with the root `pnpm test` but are not part of the coverage gate. Keep it in step with the README guide when the API changes.
- `tsconfig.base.json` — shared compiler options; each package extends it.
- `.github/workflows/ci.yml` — build, typecheck, lint, format check, test on Node 22, 24, and 26.
- `docs/pull_request_template.md`
- `.claude/` — agent setup: `settings.json` (permissions and hooks), `hooks/` (the hook scripts), `skills/` (step-by-step procedures). See "Agent setup" below.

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

Run one test file with `pnpm vitest run packages/ca-core/src/application/Result.test.ts`. Tests live next to the source as `*.test.ts`, one file per building block. Coverage thresholds are 100% for statements, branches, functions and lines (`vitest.config.ts`); new code needs tests to keep `pnpm check` green. Type-level behaviour is asserted with `expectTypeOf`, which is only enforced by `pnpm typecheck`, not by `vitest run`.

After changing `ca-core`'s `package.json` exports or build config, validate the published shape from `packages/ca-core` with `pnpm dlx publint` and `pnpm dlx @arethetypeswrong/cli --pack .`. Two attw results are expected: the "CJS resolves to ESM" warning (the package is ESM-only) and "Resolution failed" under `node10` for the subpath entries (legacy resolution ignores `exports`).

`pnpm commit` (Commitizen), `pnpm changeset`, and `changeset init` are interactive prompts and will hang in a non-interactive shell. Write commit messages and `.changeset/*.md` files directly instead.

## Conventions

- Commits follow the Commitizen / Conventional Commits format: `type(scope): subject`, for example `feat(ca-core): add Either exports`. `pnpm commit` gives the guided prompt (Commitizen with `cz-conventional-changelog`); the husky `commit-msg` hook checks every message with commitlint (`commitlint.config.js`).
- The husky `pre-commit` hook runs `pnpm lint && pnpm format:check`.
- Versioning is strict [Semantic Versioning](https://semver.org), managed by Changesets rather than commit messages. A changeset (`.changeset/*.md`) names the bump: `patch` for fixes, `minor` for backwards-compatible additions, `major` for breaking changes. While a package is at `0.y.z`, breaking changes bump `minor` and everything else bumps `patch`.
- Both packages are at `0.1.0`, the first release under the `@gijun19` scope; it has not been published to npm. Until it is, API changes are folded into the existing `0.1.0` changelog entry by editing `CHANGELOG.md` directly, with no changeset; after the first publish, every change needs a changeset and changelogs are never hand-edited. The Lerna-era releases under the old `@gimli01` scope (`ca-core` `1.0.0-alpha.*`, `eslint-config` `0.2.0-alpha.0`) and their git tags are abandoned; ignore them.
- Prettier (`.prettierrc`): double quotes, 2 spaces, `es5` trailing commas, always-parens arrows. Formatting is Prettier's job; ESLint only reports code problems.
- TypeScript 6, `strict`, `noUncheckedIndexedAccess`, `verbatimModuleSyntax` (use `import type` / `export type` for types). TypeScript is held at 6.0 because `typescript-eslint` does not support 7 yet.
- `any` is a lint warning; avoid adding new ones in public signatures.
- Publishing to npm is the maintainer's call. Do not publish or bump versions. `pnpm version-packages` (`changeset version`) consumes pending changesets and writes versions and changelogs; `pnpm release` publishes, and refuses to run while unconsumed changesets exist.

## Scope: bare bones versus optional

The test for the core entry is: could you model one aggregate and one use case without it? If not, it is core. Everything else is an opt-in subpath, so an adopter's import paths show how much of the library they use. A piece that needs a third-party runtime dependency must be a separate package, never part of `ca-core`. Framework glue may live in `ca-core` as its own subpath only if it imports the framework for types alone (as `express/` does), declares it as an optional peer dependency, and nothing else in the library imports that subpath.

Deliberately out of scope: a DI container, CQRS command/query buses, the specification pattern, unit of work, pagination helpers. Do not add them without the maintainer asking.

Nothing in the API is frozen. `0.1.0` is unpublished, and the maintainer has said names and shapes can all change, so prefer the better design over compatibility.

## Design decisions to preserve

- `Result<T, E = string>` is the union `Ok<T> | Fail<E>`, discriminated by the literal `isOk` / `isFail` properties so that checking either narrows to `value` or `error`. `Ok` has no error parameter and `Fail` has no value parameter: that is what lets a narrowed `Fail` be returned from a function with a different success type (`if (r.isFail) return r;`).
- On `Fail`, `map` and `andThen` are deliberately non-generic and `unwrapOr` is the only generic one; on `Ok` it is the reverse. TypeScript can only call a method on a union when at most one member's signature is generic. Making both generic breaks `result.map(...)` on a `Result`.
- `Id<Brand>` carries its brand in a `private declare` field, which is erased at runtime. Ids of different brands are incompatible; any branded id is assignable to plain `Id`.
- `Entity.props` is protected (state changes go through methods); `ValueObject.props` is public and frozen.
- `Entity.equals` and `ValueObject.equals` require the same concrete class (`constructor` identity), not just a matching id or props.
- `ValueObject` freezes a copy of its props, not the caller's object. Equality is one level deep: primitives by value, `Date` by timestamp, nested `ValueObject` by `equals`, everything else by reference.
- `AggregateRoot` only records events. Delivery is the caller's job after saving (`pullDomainEvents()`, or `EventDispatcher.dispatchFrom`). There is no global dispatcher and there must not be one.
- `Repository`, `UseCase`, `Mapper`, `Controller` and `DomainEvent` are interfaces, not abstract classes: they have no behaviour to inherit.
- `WatchedList` is a concrete class that keeps two arrays, the baseline and the current items, and derives `added` and `removed` from them on demand; there is no separate bookkeeping to get out of step. It copies what it is given and hands out copies. Sameness is `===` or the first item's `equals`, overridable through the protected `isSame`. It duck-types `equals` and does not import `domain/`.
- Source uses erasable TypeScript only (`erasableSyntaxOnly`): no parameter properties, enums or namespaces, so files run under Node's type stripping.

## README examples

The seven code blocks of the "registering a user" guide in `packages/ca-core/README.md` are the same code as `packages/ca-core/src/examples/register-user.test.ts`, with package imports in place of relative ones. Change the two together. Not covered by that test, and to be re-verified by hand when the API changes: the `WatchedList` and custom status rules snippets in the package README, and the "A quick look" example in the root `README.md`. To verify a snippet, put it in a temporary file under `packages/ca-core/src/` importing from `@gijun19/ca-core` (the package can import itself after `pnpm build`), run `pnpm typecheck` and `node` on it, then delete it.

## Agent setup

Hooks in `.claude/settings.json` run for Claude Code; other agents should do the same steps by hand.

- After every file edit, `.claude/hooks/format-and-lint.sh` runs Prettier on the file and ESLint on it if it is JS or TS. Lint errors come back to the agent immediately.
- Before a turn ends with uncommitted changes, `.claude/hooks/verify-on-stop.sh` runs `pnpm typecheck` and `pnpm test`. It does not run the build or the coverage gate; run `pnpm check` before committing.
- `.claude/hooks/block-publish.sh` refuses any shell command containing `npm publish`, `changeset publish` or `pnpm release`, including one that only mentions them in text. Do not work around it to publish; to write those words into a file, use a file-editing tool.

Skills in `.claude/skills/` hold the multi-step procedures. Read the matching `SKILL.md` before doing one of these by hand:

- `add-building-block` — adding or changing a public building block or entry.
- `sync-readme-guide` — keeping README code in step with the tested example.
- `release` — the Changesets release flow (maintainer only).

Personal preferences belong in `.claude/settings.local.json`, which is gitignored.

## Known state

Delete entries as they are fixed.

- Whether the `@gijun19` npm scope is available to the maintainer is unconfirmed.
- No automated release workflow.
- The `/express` entry is tested against Express 5 only.
- `main` requires one approving review, which a solo maintainer cannot give; merges have used the admin bypass.
