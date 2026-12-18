# @gijun19/ca-core

## 0.1.0

### Minor Changes

- First release under the `@gijun19` scope, starting a fresh version history that follows Semantic Versioning.
  - ESM-only with type declarations, no runtime dependencies, Node 22.12 or later. CommonJS code can still `require()` it on supported Node versions.
  - Every building block is a named export, alongside the `Domain`, `Infra` and `Interfaces` groupings. `Either`, `left` and `right` are now exported.
  - `Result` takes separate value and error types (`Result<T, E = string>`), so one function can return both `Result.ok` and `Result.fail`. Falsy values such as `0`, `""` and `false` are kept.
  - `Either` narrows correctly when both sides have compatible types.
  - `Entity` and `ValueObj` equality requires the same class. `ValueObj` copies its props before freezing them and compares `Date`s and nested value objects by value.
  - `WatchedList` no longer mutates the array it was given or reports items that were never in the list as removed.
  - `BaseRepo`, `BaseMapper` and `BaseController` methods are public, so the contracts can be called through the base type.
  - `UseCase.execute` requires its payload, `UniqueEntityId` rejects an empty string, and `shallowEqualArrays` accepts real arrays.
