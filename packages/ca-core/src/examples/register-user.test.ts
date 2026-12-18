/**
 * The "registering a user" guide from the package README, kept as a test so
 * the documented code is compiled and executed on every run. If you change
 * one, change the other.
 */
import { describe, expect, it } from "vitest";
import type { Controller, Mapper } from "../adapters/index";
import { ConflictError, ValidationError } from "../errors/index";
import { EventDispatcher } from "../events/index";
import {
  AggregateRoot,
  Guard,
  Id,
  Result,
  ValueObject,
  type DomainEvent,
  type Repository,
  type UseCase,
} from "../index";

// 1. Value object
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

// 2. Aggregate and its event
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

// 3. Repository contract
interface UserRepository extends Repository<User> {
  findByEmail(email: Email): Promise<User | null>;
}

// 4. Use case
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

// 5. Infrastructure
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

// 6. Controller
interface HttpResponse {
  status: number;
  body: unknown;
}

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

    if (result.isFail) {
      const status = result.error instanceof ConflictError ? 409 : 400;
      return { status, body: { error: result.error.message } };
    }

    return { status: 201, body: { id: result.value.id.value } };
  }
}

describe("README guide: registering a user", () => {
  const setup = () => {
    const users = new InMemoryUserRepository();
    const events = new EventDispatcher();
    const welcomed: string[] = [];
    events.on<UserRegistered>("user.registered", (event) => {
      welcomed.push(event.email);
    });
    const controller = new RegisterUserController(
      new RegisterUser(users, events)
    );
    return { users, controller, welcomed };
  };

  it("registers a new user, normalises the email and publishes the event", async () => {
    const { users, controller, welcomed } = setup();

    const response = await controller.handle({
      email: "  Ada@Example.com ",
      name: "Ada",
    });

    expect(response.status).toBe(201);
    const stored = await users.findByEmail(
      Email.create("ada@example.com").unwrap()
    );
    expect(stored?.name).toBe("Ada");
    expect(response.body).toEqual({ id: stored?.id.value });
    expect(welcomed).toEqual(["ada@example.com"]);
  });

  it("rejects a duplicate email with 409 and publishes nothing more", async () => {
    const { controller, welcomed } = setup();
    await controller.handle({ email: "ada@example.com", name: "Ada" });

    const response = await controller.handle({
      email: "ADA@example.com",
      name: "Someone else",
    });

    expect(response).toEqual({
      status: 409,
      body: { error: "ada@example.com is already registered" },
    });
    expect(welcomed).toHaveLength(1);
  });

  it.each([
    ["nope", '"nope" is not a valid email address'],
    ["   ", "email must not be empty"],
  ])("rejects the email %j with 400", async (email, error) => {
    const { controller } = setup();

    const response = await controller.handle({ email, name: "Ada" });

    expect(response).toEqual({ status: 400, body: { error } });
  });

  it("restores a stored user with the same identity and no new events", async () => {
    const { users } = setup();
    const user = User.register({
      email: Email.create("ada@example.com").unwrap(),
      name: "Ada",
    });
    await users.save(user);

    const restored = await users.findById(user.id);

    expect(restored?.equals(user)).toBe(true);
    expect(restored?.email.equals(user.email)).toBe(true);
    expect(restored?.domainEvents).toEqual([]);
  });

  it("deletes through the repository contract", async () => {
    const { users } = setup();
    const user = User.register({
      email: Email.create("ada@example.com").unwrap(),
      name: "Ada",
    });
    await users.save(user);

    await users.delete(user.id);

    expect(await users.findById(user.id)).toBeNull();
    expect(await users.findByEmail(user.email)).toBeNull();
  });

  it("changes state only through methods that enforce the rules", () => {
    const user = User.register({
      email: Email.create("ada@example.com").unwrap(),
      name: "Ada",
    });

    expect(user.rename("  ")).toEqual(Result.fail("name must not be empty"));
    expect(user.name).toBe("Ada");

    expect(user.rename(" Ada Lovelace ").isOk).toBe(true);
    expect(user.name).toBe("Ada Lovelace");
  });
});
