import { Result, type UseCase } from "@gijun19/ca-core";
import { ConflictError, ValidationError } from "@gijun19/ca-core/errors";
import type { EventDispatcher } from "@gijun19/ca-core/events";
import { Email } from "../domain/Email.ts";
import { User } from "../domain/User.ts";
import type { UserRepository } from "../domain/UserRepository.ts";

export interface RegisterUserInput {
  email: string;
  name: string;
}

export type RegisterUserOutput = Result<User, ValidationError | ConflictError>;

export class RegisterUser implements UseCase<
  RegisterUserInput,
  RegisterUserOutput
> {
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
