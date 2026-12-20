# @gijun19/ca-core

Minimal, framework-agnostic building blocks for Domain-Driven Design and Clean Architecture in TypeScript.

## Philosophy

- **Clean Architecture and DDD, not a framework.** You get the vocabulary: entities, value objects, aggregates, domain events, use cases, results and repositories. You do not get a container, a router, an ORM or a folder layout.
- **Bare bones first.** The main import is ten small concepts with no dependencies. Everything else is an opt-in subpath import, so you can see at the top of a file how much of the library it relies on.
- **Dependencies point inward.** Domain code knows nothing about HTTP or SQL; the outer layers implement contracts the inner layers define.
- **Built to be extended.** The building blocks are abstract base classes and interfaces. Extend them, implement them, override them.
- **Adopt one piece at a time.** No building block requires you to use another.

The longer version is in the [repository README](https://github.com/gijun19/clean-architecture#philosophy).

## Install

```sh
pnpm add @gijun19/ca-core
```

Requires Node 22.12 or later. The package is ESM; CommonJS code can load it with `require()` on supported Node versions. It has no dependencies; the optional `/express` entry expects you to have Express 5 installed, and nothing else touches it. TypeScript projects need `moduleResolution` set to `node16`, `nodenext` or `bundler` for the subpath imports to resolve.

> Version `0.1.0` has not been published to npm yet.

## What's in the box

**Core**, from `@gijun19/ca-core`:

| Export                 | Purpose                                                                 |
| ---------------------- | ----------------------------------------------------------------------- |
| `Entity`               | An object defined by its identity.                                      |
| `Id`                   | A typed identity: an `Id<"User">` is not an `Id<"Order">`.              |
| `ValueObject`          | An immutable object defined by its attributes.                          |
| `AggregateRoot`        | An entity that guards a consistency boundary and records domain events. |
| `DomainEvent`          | The shape of something that happened.                                   |
| `Repository`           | The persistence contract for an aggregate.                              |
| `Result`, `Ok`, `Fail` | Success or failure without throwing.                                    |
| `Guard`                | Small validation checks that return a `Result`.                         |
| `UseCase`              | The contract for one application action.                                |
| `AppError`             | The base class for failures you expect and handle.                      |

**Optional**, each from its own subpath:

| Import                          | Export                                                                                                        | Purpose                                                                       |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| `@gijun19/ca-core/events`       | `EventDispatcher`                                                                                             | An in-process publisher for domain events.                                    |
| `@gijun19/ca-core/errors`       | `NotFoundError`, `ConflictError`, `ValidationError`, `UnauthorizedError`, `ForbiddenError`, `UnexpectedError` | Common failures, ready to map to HTTP statuses.                               |
| `@gijun19/ca-core/watched-list` | `WatchedList`                                                                                                 | A collection that tracks what was added and removed.                          |
| `@gijun19/ca-core/adapters`     | `Mapper`, `Controller`                                                                                        | Interfaces that give outer-layer adapters a common shape.                     |
| `@gijun19/ca-core/express`      | `toHandler`, `errorHandler`, `errorResponse`, `statusFor`, `defaultStatusRules`                               | Glue for Express 5: controllers as route handlers, failures as HTTP statuses. |

## Guide: registering a user

The guide builds one feature from the inside out. Each step uses only what earlier steps defined, and nothing imports a web framework until the last step. This code is also a test in the repository, so it is compiled and run on every change.

### 1. Value object

A value object has no identity: two emails with the same address are the same email. The constructor is private and the factory returns a `Result`, so an invalid `Email` cannot exist. `Guard`, `map` and `andThen` chain the checks; the first failure short-circuits the rest.

```ts
import { Guard, Result, ValueObject } from "@gijun19/ca-core";

class Email extends ValueObject<{ value: string }> {
  private constructor(value: string) {
    super({ value });
  }

  get value(): string {
    return this.props.value;
  }

  static create(raw: string): Result<Email> {
    return Guard.notEmpty(raw, "email")
      .map((value) => value.trim().toLowerCase())
      .andThen((value) =>
        value.includes("@")
          ? Result.ok(new Email(value))
          : Result.fail(`"${raw}" is not a valid email address`)
      );
  }
}
```

### 2. Aggregate and its event

An aggregate root is an entity that owns a consistency boundary. `props` is protected, so state is read through getters and changed only through methods that enforce the rules, like `rename`. The second type argument brands the id: this aggregate's id is an `Id<"User">`.

When something meaningful happens, the aggregate records a domain event. Recording does not deliver anything; that happens after the aggregate is saved. Two factories keep the difference clear: `register` is a new user and records the event, `restore` rebuilds one from storage and does not.

```ts
import { AggregateRoot, Id, type DomainEvent } from "@gijun19/ca-core";

class UserRegistered implements DomainEvent {
  readonly name = "user.registered";
  readonly occurredAt = new Date();
  readonly aggregateId: Id<"User">;
  readonly email: string;

  constructor(user: User) {
    this.aggregateId = user.id;
    this.email = user.email.value;
  }
}

interface UserProps {
  email: Email;
  name: string;
}

class User extends AggregateRoot<UserProps, "User"> {
  private constructor(props: UserProps, id?: Id<"User">) {
    super(props, id);
  }

  get email(): Email {
    return this.props.email;
  }

  get name(): string {
    return this.props.name;
  }

  /** A new user: gets a fresh id and records that it happened. */
  static register(props: UserProps): User {
    const user = new User(props);
    user.record(new UserRegistered(user));
    return user;
  }

  /** An existing user loaded from storage: no event. */
  static restore(props: UserProps, id: Id<"User">): User {
    return new User(props, id);
  }

  rename(name: string): Result<void> {
    const checked = Guard.notEmpty(name, "name");
    if (checked.isFail) return checked;

    this.props.name = checked.value.trim();
    return Result.ok();
  }
}
```

### 3. Repository contract

The application declares what it needs from storage. `Repository` provides `findById`, `save` and `delete`, typed to the aggregate's own id; add the queries your use cases require.

```ts
import type { Repository } from "@gijun19/ca-core";

interface UserRepository extends Repository<User> {
  findByEmail(email: Email): Promise<User | null>;
}
```

### 4. Use case

A use case is one application action. Expected failures are values, not exceptions: the return type lists every way the action can fail. Checking `isFail` narrows the result, so after the early return `email.value` is an `Email` with no further checks.

```ts
import { Result, type UseCase } from "@gijun19/ca-core";
import { ConflictError, ValidationError } from "@gijun19/ca-core/errors";
import type { EventDispatcher } from "@gijun19/ca-core/events";

interface RegisterUserInput {
  email: string;
  name: string;
}

type RegisterUserOutput = Result<User, ValidationError | ConflictError>;

class RegisterUser implements UseCase<RegisterUserInput, RegisterUserOutput> {
  private readonly users: UserRepository;
  private readonly events: EventDispatcher;

  constructor(users: UserRepository, events: EventDispatcher) {
    this.users = users;
    this.events = events;
  }

  async execute(input: RegisterUserInput): Promise<RegisterUserOutput> {
    const email = Email.create(input.email);
    if (email.isFail) {
      return Result.fail(new ValidationError(email.error));
    }

    if (await this.users.findByEmail(email.value)) {
      return Result.fail(
        new ConflictError(`${email.value.value} is already registered`)
      );
    }

    const user = User.register({ email: email.value, name: input.name });
    await this.users.save(user);
    await this.events.dispatchFrom(user);

    return Result.ok(user);
  }
}
```

### 5. Infrastructure

The outer layer implements the contract. A mapper keeps the storage shape out of the domain. This repository is in-memory; a Postgres or Mongo version implements the same `UserRepository` and nothing above it changes.

```ts
import { Id } from "@gijun19/ca-core";
import type { Mapper } from "@gijun19/ca-core/adapters";

interface UserRow {
  id: string;
  email: string;
  name: string;
}

class UserMapper implements Mapper<User, UserRow> {
  toPersistence(user: User): UserRow {
    return { id: user.id.value, email: user.email.value, name: user.name };
  }

  toDomain(row: UserRow): User {
    return User.restore(
      { email: Email.create(row.email).unwrap(), name: row.name },
      new Id(row.id)
    );
  }
}

class InMemoryUserRepository implements UserRepository {
  private readonly rows = new Map<string, UserRow>();
  private readonly mapper = new UserMapper();

  async findById(id: Id<"User">): Promise<User | null> {
    const row = this.rows.get(id.value);
    return row ? this.mapper.toDomain(row) : null;
  }

  async findByEmail(email: Email): Promise<User | null> {
    const row = [...this.rows.values()].find((r) => r.email === email.value);
    return row ? this.mapper.toDomain(row) : null;
  }

  async save(user: User): Promise<void> {
    this.rows.set(user.id.value, this.mapper.toPersistence(user));
  }

  async delete(id: Id<"User">): Promise<void> {
    this.rows.delete(id.value);
  }
}
```

### 6. Controller

A controller translates between a transport and a use case. It returns a plain object, so it does not depend on the framework. `errorResponse` from the optional `/express` entry turns a failure into a status and a body: the error classes from `/errors` each map to their HTTP status.

```ts
import type { Controller } from "@gijun19/ca-core/adapters";
import { errorResponse, type HttpResponse } from "@gijun19/ca-core/express";

class RegisterUserController implements Controller<
  RegisterUserInput,
  HttpResponse
> {
  private readonly registerUser: RegisterUser;

  constructor(registerUser: RegisterUser) {
    this.registerUser = registerUser;
  }

  async handle(input: RegisterUserInput): Promise<HttpResponse> {
    const result = await this.registerUser.execute(input);

    if (result.isFail) return errorResponse(result.error);

    return { status: 201, body: { id: result.value.id.value } };
  }
}
```

### 7. Wiring

The framework appears only at the edge, where the pieces are put together. `toHandler` turns the controller into an Express route handler, and `errorHandler` answers for any `AppError` that was thrown instead of returned.

```ts
import express, { type Express } from "express";
import { EventDispatcher } from "@gijun19/ca-core/events";
import { errorHandler, toHandler } from "@gijun19/ca-core/express";

function createApp(sendWelcomeEmail: (email: string) => void): Express {
  const events = new EventDispatcher();
  events.on<UserRegistered>("user.registered", (event) => {
    sendWelcomeEmail(event.email);
  });

  const controller = new RegisterUserController(
    new RegisterUser(new InMemoryUserRepository(), events)
  );

  const app = express();
  app.use(express.json());
  app.post("/users", toHandler(controller));
  app.use(errorHandler());
  return app;
}
```

Not using Express? Skip the `/express` entry: a controller is a plain object, and calling `controller.handle(input)` from any router, queue consumer or CLI is one line.

## Reference

### `Id<Brand>`

`new Id()` generates a UUID; `new Id(value)` wraps an existing one. An empty string is rejected. `Brand` is a compile-time label only: `Id<"User">` and `Id<"Order">` are different types, and both are assignable to a plain `Id`.

### `Entity<Props, Brand>`

Abstract base class. `id` is public; `props` is protected. `equals(other)` is true when both are the same class and have the same id, whatever their props.

### `ValueObject<Props>`

Abstract base class. `props` is copied and frozen on construction. `equals(other)` is true when both are the same class and every prop is equal: primitives by value, `Date`s by timestamp, nested value objects by their own `equals`, anything else by reference. Nested plain objects and arrays are not frozen, so prefer primitives and other value objects as props.

### `AggregateRoot<Props, Brand>`

An `Entity` that records domain events. Call the protected `record(event)` from inside the aggregate. `domainEvents` lists what has been recorded; `pullDomainEvents()` returns the events and clears them, so each is published once.

### `DomainEvent`

An interface: `name` (a stable string handlers subscribe to), `occurredAt` and `aggregateId`. Add your own fields in the implementing class.

### `Repository<Aggregate>`

An interface with `findById(id)`, `save(aggregate)` and `delete(id)`. `save` inserts or replaces.

### `Result<Value, Error = string>`

Either an `Ok<Value>` or a `Fail<Error>`. Create them with `Result.ok(value)` and `Result.fail(error)`.

| Member                  | Behaviour                                                                                          |
| ----------------------- | -------------------------------------------------------------------------------------------------- |
| `isOk`, `isFail`        | Discriminants. Checking either narrows the result to `Ok` (with `value`) or `Fail` (with `error`). |
| `map(fn)`               | Transforms the value of an `Ok`; a `Fail` passes through.                                          |
| `andThen(fn)`           | Chains an operation that returns another `Result`; a `Fail` short-circuits.                        |
| `unwrap()`              | Returns the value, or throws the error. For places where failure is a bug.                         |
| `unwrapOr(fallback)`    | Returns the value, or the fallback.                                                                |
| `Result.combine([...])` | The first failure, or an `Ok` holding every value as a tuple.                                      |

A narrowed `Fail` can be returned from a function with a different success type, so `if (result.isFail) return result;` works as an early return.

### `Guard`

`defined(value, name)`, `notEmpty(string, name)`, `inRange(number, min, max, name)` and `oneOf(value, allowed, name)`. Each returns a `Result` with the checked value or a message that starts with `name`.

### `UseCase<Input, Output>`

An interface with one method, `execute(input)`, returning `Output` or `Promise<Output>`. A use case with no input is a `UseCase<void, Output>`.

### `AppError`

Abstract base class extending `Error`. Its `name` is the concrete class name, and it accepts a `cause`.

### `EventDispatcher` (`/events`)

`on(name, handler)` registers a handler and returns a function that removes it. `dispatch(event)` runs the handlers for that event name one at a time, in registration order; a handler that throws stops the dispatch. `dispatchFrom(aggregate)` pulls the aggregate's events and dispatches each. It is an instance you create and inject, not a global.

### `WatchedList<Item>` (`/watched-list`)

A collection for an aggregate's children. It remembers what it held when it was loaded, so a repository can write only the difference.

```ts
import { WatchedList } from "@gijun19/ca-core/watched-list";

const tags = new WatchedList(["ddd", "node"]);
tags.add("typescript");
tags.remove("ddd");

tags.items; // ["node", "typescript"]
tags.added; // ["typescript"]
tags.removed; // ["ddd"]

// In the repository: insert `added`, delete `removed`, then
tags.commit();
tags.hasChanges; // false
```

- `items`, `added` and `removed` are read-only copies; `size`, `has(item)` and `hasChanges` answer the obvious questions.
- `add(item)` ignores an item that is already there. `remove(item)` ignores one that is not.
- `replace(items)` makes the list hold exactly those items and reports only the real difference.
- `commit()` accepts the current items as the new baseline.
- Two items are the same when they are identical or when the first has an `equals` method that accepts the second, so primitives, entities and value objects work as they are. For anything else, extend the class and override the protected `isSame(a, b)`.

### `Mapper` and `Controller` (`/adapters`)

`Mapper<Domain, Persistence>` has `toDomain` and `toPersistence`. `Controller<Request, Response>` has `handle(request)`. Both are interfaces with no behaviour.

### Express glue (`/express`)

Needs Express 5 in your project; it is used for its types only, so this entry adds no code that loads Express.

- `HttpResponse` is what a controller returns: `{ status, body?, headers? }`. `body` is sent as JSON; without one the response is empty.
- `toHandler(controller, toInput?)` returns an Express route handler. `toInput(req)` builds the controller's input and defaults to `req.body`. Anything thrown goes to Express's error handling.
- `statusFor(error, rules?)` returns the HTTP status for an error: 400 `ValidationError`, 401 `UnauthorizedError`, 403 `ForbiddenError`, 404 `NotFoundError`, 409 `ConflictError`, otherwise 500. Subclasses inherit their parent's status.
- `errorResponse(error, rules?)` returns `{ status, body: { error: message } }`. A 500 always says `Internal Server Error`, so internals do not leak.
- `errorHandler(rules?)` is error middleware that sends `errorResponse` for a thrown `AppError`. Other errors are bugs and pass through to the next error handler.

To map your own errors, put rules in front of the defaults. The first matching rule wins:

```ts
import { AppError } from "@gijun19/ca-core";
import {
  defaultStatusRules,
  errorHandler,
  statusFor,
  type StatusRule,
} from "@gijun19/ca-core/express";

class PaymentRequired extends AppError {}

const rules: StatusRule[] = [[PaymentRequired, 402], ...defaultStatusRules];

statusFor(new PaymentRequired("card declined"), rules); // 402
app.use(errorHandler(rules));
```

## License

[MIT](https://github.com/gijun19/clean-architecture/blob/main/LICENSE)
