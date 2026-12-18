/**
 * The "registering a user" guide from the package README, kept as a test so
 * the documented code is compiled and executed on every run. If you change
 * one, change the other.
 */
import { describe, expect, it } from "vitest";
import {
  BaseController,
  BaseMapper,
  BaseRepo,
  Entity,
  Result,
  UniqueEntityId,
  UseCaseError,
  ValueObj,
  left,
  right,
  type Either,
  type UseCase,
} from "../index";

// 1. Value object
interface EmailProps {
  value: string;
}

class Email extends ValueObj<EmailProps> {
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

// 2. Entity
interface UserProps {
  email: Email;
  name: string;
}

class User extends Entity<UserProps> {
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

// 3. Repository contract
abstract class UserRepo extends BaseRepo<User> {
  abstract findByEmail(email: Email): Promise<User | null>;
}

// 4. Use case
class InvalidEmailError extends UseCaseError {}

class EmailTakenError extends UseCaseError {
  constructor(email: string) {
    super(`${email} is already registered`);
  }
}

interface RegisterUserDto {
  email: string;
  name: string;
}

type RegisterUserResult = Either<InvalidEmailError | EmailTakenError, User>;

class RegisterUser implements UseCase<RegisterUserDto, RegisterUserResult> {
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

// 5. Infrastructure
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

class InMemoryUserRepo extends UserRepo {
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

// 6. Controller
interface HttpResponse {
  status: number;
  body: unknown;
}

class RegisterUserController extends BaseController<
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

describe("README guide: registering a user", () => {
  const setup = () => {
    const repo = new InMemoryUserRepo();
    const controller = new RegisterUserController(new RegisterUser(repo));
    return { repo, controller };
  };

  it("registers a new user and normalises the email", async () => {
    const { repo, controller } = setup();

    const response = await controller.execute({
      email: "  Ada@Example.com ",
      name: "Ada",
    });

    expect(response.status).toBe(201);
    const email = Email.create("ada@example.com").value!;
    const stored = await repo.findByEmail(email);
    expect(stored?.props.name).toBe("Ada");
    expect(response.body).toEqual({ id: stored?.uuid.value });
  });

  it("rejects a duplicate email with 409", async () => {
    const { controller } = setup();
    await controller.execute({ email: "ada@example.com", name: "Ada" });

    const response = await controller.execute({
      email: "ADA@example.com",
      name: "Someone else",
    });

    expect(response).toEqual({
      status: 409,
      body: { error: "ada@example.com is already registered" },
    });
  });

  it("rejects an invalid email with 400", async () => {
    const { controller } = setup();

    const response = await controller.execute({ email: "nope", name: "Ada" });

    expect(response).toEqual({
      status: 400,
      body: { error: '"nope" is not a valid email address' },
    });
  });

  it("round-trips an entity through the mapper with its identity intact", async () => {
    const mapper = new UserMapper();
    const user = User.create({
      email: Email.create("ada@example.com").value!,
      name: "Ada",
    });

    const restored = mapper.toDomain(mapper.toPersistence(user));

    expect(restored.equals(user)).toBe(true);
    expect(restored.email.equals(user.email)).toBe(true);
  });

  it("saves many and reports existence through the repository contract", async () => {
    const { repo } = setup();
    const make = (address: string) =>
      User.create({ email: Email.create(address).value!, name: address });
    const [a, b] = await repo.saveMany([make("a@x.io"), make("b@x.io")]);

    expect(await repo.exists(a!)).toBe(true);
    expect(await repo.exists(b!)).toBe(true);
    expect(await repo.exists(make("c@x.io"))).toBe(false);
  });
});
