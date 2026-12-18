# clean-architecture

[![CI](https://github.com/gijun19/clean-architecture/actions/workflows/ci.yml/badge.svg)](https://github.com/gijun19/clean-architecture/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](./LICENSE)

Minimal building blocks for Domain-Driven Design and Clean Architecture in TypeScript, for backends built on unopinionated frameworks such as Express.

## Philosophy

Frameworks like Express give you a router and leave the rest to you. That freedom is the point, but it also means every project reinvents the same handful of structures, and business rules tend to end up inside route handlers. This library supplies those structures and nothing else.

**Clean Architecture and DDD, not a framework.** The library gives you the vocabulary of the two disciplines: entities, value objects, use cases, results, repositories, mappers and controllers. It does not give you a container, a router, an ORM or a folder layout. Your framework stays in charge of everything it already does well.

**Minimal on purpose.** Each building block is a small class or interface that you can read in a minute. There are no decorators, no reflection, no code generation and no runtime dependencies. If a concept can be left to plain TypeScript, it is.

**Dependencies point inward.** Domain code knows nothing about HTTP or SQL. Use cases depend on abstract contracts such as `BaseRepo`; infrastructure implements them. Swapping Postgres for an in-memory store in a test, or Express for a queue consumer, touches only the outer layer.

**Built to be extended.** The building blocks are abstract base classes and interfaces, so you adopt them through ordinary object-oriented means: extend a base class, implement a contract, override a method. Nothing is sealed. When your project needs a richer repository or a stricter entity, subclass the one provided and add to it.

**Adopt one piece at a time.** Nothing depends on you using everything. Start by returning a `Result` from one function or modelling one `ValueObj`, and take more only when it earns its place.

## A quick look

```ts
import { Entity, Result, ValueObj } from "@gijun19/ca-core";

class Email extends ValueObj<{ value: string }> {
  static create(raw: string): Result<Email> {
    const value = raw.trim().toLowerCase();
    return value.includes("@")
      ? Result.ok(new Email({ value }))
      : Result.fail(`"${raw}" is not a valid email address`);
  }
}

class User extends Entity<{ email: Email; name: string }> {}

const email = Email.create("Ada@Example.com");

if (email.isSuccess && email.value) {
  const user = new User({ email: email.value, name: "Ada" });
  user.uuid.value; // a generated UUID
}
```

The [`ca-core` guide](./packages/ca-core/README.md) walks through a complete feature, from value object to HTTP handler.

## Packages

| Package                                              | What it is                                                              |
| ---------------------------------------------------- | ----------------------------------------------------------------------- |
| [`@gijun19/ca-core`](./packages/ca-core)             | The library: domain, application and infrastructure building blocks.    |
| [`@gijun19/eslint-config`](./packages/eslint-config) | The shared ESLint flat config used by this repository. Usable anywhere. |

## Building blocks

| Layer          | Export                      | Purpose                                                 |
| -------------- | --------------------------- | ------------------------------------------------------- |
| Domain         | `Entity`, `UniqueEntityId`  | Objects defined by identity.                            |
| Domain         | `ValueObj`                  | Immutable objects defined by their attributes.          |
| Domain         | `WatchedList`               | A collection that tracks what was added and removed.    |
| Application    | `UseCase`                   | The contract for one application action.                |
| Application    | `Result`                    | Success or failure without throwing.                    |
| Application    | `Either`, `left`, `right`   | A typed choice between failure and success values.      |
| Application    | `UseCaseError`, `AppErrors` | Base types for expected and unexpected failures.        |
| Infrastructure | `BaseRepo`, `BaseMapper`    | Persistence contracts for the outer layer to implement. |
| Interfaces     | `BaseController`            | The entry point a delivery mechanism calls.             |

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
