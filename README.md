# clean-architecture

[![CI](https://github.com/gijun19/clean-architecture/actions/workflows/ci.yml/badge.svg)](https://github.com/gijun19/clean-architecture/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](./LICENSE)

Minimal building blocks for Domain-Driven Design and Clean Architecture in TypeScript, for backends built on unopinionated frameworks such as Express.

## Philosophy

Frameworks like Express give you a router and leave the rest to you. That freedom is the point, but it also means every project reinvents the same handful of structures, and business rules tend to end up inside route handlers. This library supplies those structures and nothing else.

**Clean Architecture and DDD, not a framework.** The library gives you the vocabulary of the two disciplines: entities, value objects, aggregates, domain events, use cases, results and repositories. It does not give you a container, a router, an ORM or a folder layout. Your framework stays in charge of everything it already does well.

**Bare bones first.** The core is ten small concepts, each readable in a minute, with no decorators, no reflection, no code generation and no runtime dependencies. Anything beyond that is an opt-in import: the event dispatcher, the error set and the adapter conventions each live at their own path, so the top of a file shows how much of the library it relies on.

**Dependencies point inward.** Domain code knows nothing about HTTP or SQL. Use cases depend on contracts such as `Repository`; infrastructure implements them. Swapping Postgres for an in-memory store in a test, or Express for a queue consumer, touches only the outer layer.

**Built to be extended.** The building blocks are abstract base classes and interfaces, so you adopt them through ordinary object-oriented means: extend a base class, implement a contract, override a method. Nothing is sealed. When your project needs a richer repository or a stricter entity, extend the one provided and add to it.

**Adopt one piece at a time.** Nothing depends on you using everything. Start by returning a `Result` from one function or modelling one `ValueObject`, and take more only when it earns its place.

## A quick look

```ts
import { Entity, Guard, Result, ValueObject } from "@gijun19/ca-core";

class Email extends ValueObject<{ value: string }> {
  static create(raw: string): Result<Email> {
    return Guard.notEmpty(raw, "email")
      .map((value) => value.trim().toLowerCase())
      .andThen((value) =>
        value.includes("@")
          ? Result.ok(new Email({ value }))
          : Result.fail(`"${raw}" is not a valid email address`)
      );
  }
}

class User extends Entity<{ email: Email; name: string }, "User"> {}

const email = Email.create("Ada@Example.com");

if (email.isOk) {
  const user = new User({ email: email.value, name: "Ada" });
  user.id; // Id<"User">, a generated UUID
} else {
  email.error; // string
}
```

The [`ca-core` guide](./packages/ca-core/README.md) walks through a complete feature, from value object to HTTP handler, including an aggregate that publishes a domain event.

## Packages

| Package                                              | What it is                                                                                                                                      |
| ---------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| [`@gijun19/ca-core`](./packages/ca-core)             | The library: a bare-bones core plus optional subpath imports.                                                                                   |
| [`@gijun19/eslint-config`](./packages/eslint-config) | The shared ESLint flat config used by this repository, plus `layers()`, which makes an import from an inner layer to an outer one a lint error. |

For a complete service laid out in layers, with the dependency rule enforced by the linter, see [`examples/user-service`](./examples/user-service).

## Building blocks

**Core**, from `@gijun19/ca-core`:

| Layer       | Export                         | Purpose                                                          |
| ----------- | ------------------------------ | ---------------------------------------------------------------- |
| Domain      | `Entity`, `Id`                 | Objects defined by identity, with ids typed per entity.          |
| Domain      | `ValueObject`                  | Immutable objects defined by their attributes.                   |
| Domain      | `AggregateRoot`, `DomainEvent` | A consistency boundary that records what happened to it.         |
| Domain      | `Repository`                   | The persistence contract for an aggregate.                       |
| Application | `UseCase`                      | The contract for one application action.                         |
| Application | `Result`, `Guard`              | Success or failure without throwing, and checks that produce it. |
| Application | `AppError`                     | The base class for failures you expect and handle.               |

**Optional**, each from its own subpath:

| Import                          | Export                                          | Purpose                                                                       |
| ------------------------------- | ----------------------------------------------- | ----------------------------------------------------------------------------- |
| `@gijun19/ca-core/events`       | `EventDispatcher`                               | An in-process publisher for domain events.                                    |
| `@gijun19/ca-core/errors`       | `NotFoundError`, `ConflictError`, and four more | Common failures, ready to map to HTTP statuses.                               |
| `@gijun19/ca-core/watched-list` | `WatchedList`                                   | A collection that tracks what was added and removed.                          |
| `@gijun19/ca-core/adapters`     | `Mapper`, `Controller`                          | Interfaces that give outer-layer adapters a common shape.                     |
| `@gijun19/ca-core/express`      | `toHandler`, `errorHandler`, and three more     | Glue for Express 5: controllers as route handlers, failures as HTTP statuses. |

Deliberately left out: a dependency-injection container, CQRS buses, the specification pattern, unit of work and pagination helpers. Each is a framework-sized opinion.

## Status

The library is pre-1.0 and the API may still change between minor versions. It follows [Semantic Versioning](https://semver.org); while the version is `0.y.z`, a breaking change bumps the minor version. Version `0.1.0` is the first release under the `@gijun19` scope and has not been published to npm yet.

Every building block is covered by behavioural tests, and the usage guide in the `ca-core` README runs as a test, so the documented examples cannot drift from the code.

## Development

Requires Node 22.12 or later (Node 26 LTS recommended) and pnpm 12.

```sh
pnpm install
pnpm check   # build, typecheck, lint, format check, tests
```

Commits follow [Conventional Commits](https://www.conventionalcommits.org); `pnpm commit` opens a guided prompt. Changes to a published package need a changeset: run `pnpm changeset`.

## License

[MIT](./LICENSE)
