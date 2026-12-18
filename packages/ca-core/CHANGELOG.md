# @gijun19/ca-core

## 0.1.0

### Minor Changes

- Initial release under the `@gijun19` scope, starting a fresh version history that follows Semantic Versioning.
  - ESM-only with type declarations, no runtime dependencies, Node 22.12 or later.
  - Core: `Entity`, `Id`, `ValueObject`, `AggregateRoot`, `DomainEvent`, `Repository`, `Result` (`Ok`, `Fail`), `Guard`, `UseCase` and `AppError`.
  - Optional subpath imports: `/events` (`EventDispatcher`), `/errors` (common failures), `/watched-list` (`WatchedList`) and `/adapters` (`Mapper`, `Controller`).
