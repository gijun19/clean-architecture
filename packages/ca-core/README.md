# @gijun19/ca-core

Minimal, framework-agnostic building blocks for Domain-Driven Design and Clean Architecture in TypeScript.

## Philosophy

- **Clean Architecture and DDD, not a framework.** You get entities, value objects, use cases, results, repositories, mappers and controllers. You do not get a container, a router, an ORM or a folder layout.
- **Minimal on purpose.** Small classes and interfaces, no decorators, no reflection, no runtime dependencies.
- **Dependencies point inward.** Domain code knows nothing about HTTP or SQL; the outer layers implement contracts the inner layers define.
- **Built to be extended.** Everything is an abstract base class or an interface. Extend it, implement it, override it.
- **Adopt one piece at a time.** No building block requires another.

The longer version is in the [repository README](https://github.com/gijun19/clean-architecture#philosophy).

## Install

```sh
pnpm add @gijun19/ca-core
```

Requires Node 22.12 or later. The package is ESM; CommonJS code can load it with `require()` on supported Node versions. It has no dependencies.

> Version `0.1.0` has not been published to npm yet.

## Guide: registering a user

The example builds one feature from the inside out. Each step uses only what the previous steps defined, and no step imports a web framework or a database driver until the last one.

### 1. Value object

A value object has no identity: two emails with the same address are the same email. Validation lives in a factory that returns a `Result`, so an invalid `Email` can never exist.

```ts
import { Result, ValueObj } from "@gijun19/ca-core";

interface EmailProps {
  value: string;
}

export class Email extends ValueObj<EmailProps> {
  private constructor(props: EmailProps) {
    super(props);
  }

  get value(): string {
    return this.props.value;
  }

  static create(raw: string): Result<Email> {
    const value = raw.trim().toLowerCase();
    if (!value.includes("@")) {
      return Result.fail(`"${raw}" is not a valid email address`);
    }
    return Result.ok(new Email({ value }));
  }
}
```

### 2. Entity

An entity has an identity that outlives its attributes. Omit the id to create a new one, or pass an existing id when loading from storage.

```ts
import { Entity, UniqueEntityId } from "@gijun19/ca-core";

interface UserProps {
  email: Email;
  name: string;
}

export class User extends Entity<UserProps> {
  private constructor(props: UserProps, id?: UniqueEntityId) {
    super(props, id);
  }

  get email(): Email {
    return this.props.email;
  }

  static create(props: UserProps, id?: UniqueEntityId): User {
    return new User(props, id);
  }
}
```

### 3. Repository contract

The application layer declares what it needs from storage. `BaseRepo` provides `exists`, `saveOne` and `saveMany`; add the queries your use cases require.

```ts
import { BaseRepo } from "@gijun19/ca-core";

export abstract class UserRepo extends BaseRepo<User> {
  abstract findByEmail(email: Email): Promise<User | null>;
}
```

### 4. Use case

A use case is one application action. Expected failures are values, not exceptions: the return type lists every way the action can fail, and the compiler makes callers handle them.

```ts
import {
  UseCaseError,
  left,
  right,
  type Either,
  type UseCase,
} from "@gijun19/ca-core";

export class InvalidEmailError extends UseCaseError {}

export class EmailTakenError extends UseCaseError {
  constructor(email: string) {
    super(`${email} is already registered`);
  }
}

export interface RegisterUserDto {
  email: string;
  name: string;
}

type RegisterUserResult = Either<InvalidEmailError | EmailTakenError, User>;

export class RegisterUser implements UseCase<
  RegisterUserDto,
  RegisterUserResult
> {
  private readonly users: UserRepo;

  constructor(users: UserRepo) {
    this.users = users;
  }

  async execute(dto: RegisterUserDto): Promise<RegisterUserResult> {
    const email = Email.create(dto.email);
    if (email.isFailure || !email.value) {
      return left(new InvalidEmailError(email.error ?? "Invalid email"));
    }

    if (await this.users.findByEmail(email.value)) {
      return left(new EmailTakenError(email.value.value));
    }

    const user = User.create({ email: email.value, name: dto.name });
    return right(await this.users.saveOne(user));
  }
}
```

### 5. Infrastructure

The outer layer implements the contract. A mapper keeps the storage shape out of the domain. This one is in-memory; a Postgres or Mongo version implements the same `UserRepo` and nothing above it changes.

```ts
import { BaseMapper, UniqueEntityId } from "@gijun19/ca-core";

interface UserRow {
  id: string;
  email: string;
  name: string;
}

class UserMapper extends BaseMapper<User, UserRow> {
  toPersistence(user: User): UserRow {
    return {
      id: user.uuid.value,
      email: user.email.value,
      name: user.props.name,
    };
  }

  toDomain(row: UserRow): User {
    const email = Email.create(row.email);
    if (!email.value) throw new Error(`Corrupt user row ${row.id}`);
    return User.create(
      { email: email.value, name: row.name },
      new UniqueEntityId(row.id)
    );
  }
}

export class InMemoryUserRepo extends UserRepo {
  private readonly rows = new Map<string, UserRow>();
  private readonly mapper = new UserMapper();

  async exists(user: User): Promise<boolean> {
    return this.rows.has(user.uuid.value);
  }

  async saveOne(user: User): Promise<User> {
    this.rows.set(user.uuid.value, this.mapper.toPersistence(user));
    return user;
  }

  async saveMany(users: User[]): Promise<User[]> {
    return Promise.all(users.map((user) => this.saveOne(user)));
  }

  async findByEmail(email: Email): Promise<User | null> {
    const row = [...this.rows.values()].find((r) => r.email === email.value);
    return row ? this.mapper.toDomain(row) : null;
  }
}
```

### 6. Controller and framework

A controller translates between a transport and a use case. It returns a plain object, so it has no dependency on the framework either.

```ts
import { BaseController } from "@gijun19/ca-core";

interface HttpResponse {
  status: number;
  body: unknown;
}

export class RegisterUserController extends BaseController<
  RegisterUserDto,
  HttpResponse
> {
  private readonly registerUser: RegisterUser;

  constructor(registerUser: RegisterUser) {
    super();
    this.registerUser = registerUser;
  }

  async execute(dto: RegisterUserDto): Promise<HttpResponse> {
    const result = await this.registerUser.execute(dto);

    if (result.isLeft()) {
      const status = result.value instanceof EmailTakenError ? 409 : 400;
      return { status, body: { error: result.value.message } };
    }

    return { status: 201, body: { id: result.value.uuid.value } };
  }
}
```

The framework appears only at the edge, where the pieces are wired together. With Express:

```ts
import express from "express";

const controller = new RegisterUserController(
  new RegisterUser(new InMemoryUserRepo())
);

const app = express();
app.use(express.json());

app.post("/users", async (req, res) => {
  const { status, body } = await controller.execute(req.body);
  res.status(status).json(body);
});
```

## Reference

### `Entity<Props>`

Abstract base class. `props` holds the attributes and `uuid` the identity. `equals(other)` is true when both are the same class and have the same id.

### `UniqueEntityId`

`new UniqueEntityId()` generates a UUID; `new UniqueEntityId(id)` wraps an existing one. An empty string is rejected.

### `ValueObj<Props>`

Abstract base class. `props` is copied and frozen on construction. `equals(other)` is true when both are the same class and every prop is equal: primitives by value, `Date`s by timestamp, nested value objects by their own `equals`, anything else by reference. Nested plain objects and arrays are not frozen, so prefer primitives and other value objects as props.

### `WatchedList<Item>`

An abstract collection for an aggregate's children. It records which items were added and which were removed since it was loaded, so a repository can write only the difference. Implement `compareItems` to say when two items are the same.

```ts
import { WatchedList } from "@gijun19/ca-core";

class Tags extends WatchedList<string> {
  compareItems(a: string, b: string): boolean {
    return a === b;
  }
}

const tags = new Tags(["ddd"]);
tags.add("typescript");
tags.remove("ddd");

tags.getItems(); // ["typescript"]
tags.getNewItems(); // ["typescript"]
tags.getRemovedItems(); // ["ddd"]
```

### `Result<Value, Error = string>`

`Result.ok(value)` and `Result.fail(error)`. Read `isSuccess` / `isFailure`, then `value` or `error`. A function declared to return `Result<User>` can return either.

### `Either<Left, Right>`

`left(failure)` and `right(success)`. Narrow with `isLeft()` / `isRight()`, then read `value`. Use it instead of `Result` when callers need to tell several failure types apart.

### `UseCase<Input, Output>`

Interface with one method, `execute(input)`, returning `Output` or `Promise<Output>`. A use case with no input is a `UseCase<void, Output>`.

### `UseCaseError` and `AppErrors`

`UseCaseError` is the abstract base for expected failures and carries a `message`. `AppErrors.UnexpectedError` wraps a failure nobody planned for as a failed `Result`.

### `BaseRepo<Aggregate>`

Abstract contract with `exists`, `saveOne` and `saveMany`.

### `BaseMapper<Domain, Persistence>`

Abstract contract with `toPersistence` and `toDomain`.

### `BaseController<Request, Response>`

Abstract contract with `execute(request)`.

### Layer namespaces

The same classes are also grouped as `Domain`, `Infra` and `Interfaces`, for example `class User extends Domain.Entity<UserProps>`. These are plain objects: they work where a value is expected but not as type names, so prefer the named exports.

## License

[MIT](https://github.com/gijun19/clean-architecture/blob/main/LICENSE)
