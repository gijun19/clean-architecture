# packages/ca-core

The library, `@gijun19/ca-core`. Source in `src/`, bundled by tsdown to `dist/` (gitignored) as ESM only, with type declarations.

- Do not add a CJS build: two copies of the classes in one process break `instanceof` checks such as `Entity.equals`. CommonJS consumers use `require()` of ESM, which Node 22.12+ supports.
- Zero runtime dependencies; keep it that way. `express` and `@types/express` are optional peer dependencies, needed only by adopters who import `/express`.
- No Express, ORM or DI-container imports anywhere except the fenced-off `express/` entry.

## Entries

- `src/index.ts` — the core entry: `Id`, `Entity`, `ValueObject`, `AggregateRoot`, `DomainEvent`, `Repository` (in `domain/`) and `Result`/`Ok`/`Fail`, `Guard`, `UseCase`, `AppError` (in `application/`).
- Optional entries, each a subpath export with its own `index.ts`: `events/` (`EventDispatcher`), `errors/` (common `AppError` subclasses), `watched-list/` (`WatchedList`), `adapters/` (`Mapper`, `Controller` interfaces), `express/` (`toHandler`, `errorHandler`, `errorResponse`, `statusFor`: glue for Express 5, importing Express for types only).
- Anything not exported from one of those six entry files is not public. `src/index.test.ts` pins the exports of every entry.
- Adding an entry means four edits: `tsdown.config.ts` `entry`, `package.json` `exports`, `src/index.test.ts`, and the `layers()` list in the root `eslint.config.js`.
- The root `eslint.config.js` enforces the import order: `domain/` < `application/` < the optional entries, which may not import each other, < `express/`, which may import all of them.
- One `*.test.ts` per building block, next to it.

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

## README examples

The seven code blocks of the "registering a user" guide in `README.md` are the same code as `src/examples/register-user.test.ts`, with package imports in place of relative ones. Change the two together.

Not covered by that test, and to be re-verified by hand when the API changes: the `WatchedList` and custom status rules snippets in this package's README, and the "A quick look" example in the root `README.md`. To verify a snippet, put it in a temporary file under `src/` importing from `@gijun19/ca-core` (the package can import itself after `pnpm build`), run `pnpm typecheck` and `node` on it, then delete it.

## Package shape

After changing `package.json` exports or the build config, run from this directory `pnpm dlx publint` and `pnpm dlx @arethetypeswrong/cli --pack .`. Two attw results are expected: the "CJS resolves to ESM" warning (the package is ESM-only) and "Resolution failed" under `node10` for the subpath entries (legacy resolution ignores `exports`).
