import { Id, Result, type UseCase } from "@gijun19/ca-core";
import { NotFoundError, ValidationError } from "@gijun19/ca-core/errors";
import type { EventDispatcher } from "@gijun19/ca-core/events";
import { Role } from "../domain/Role.ts";
import type { User } from "../domain/User.ts";
import type { UserRepository } from "../domain/UserRepository.ts";

export interface AssignRolesInput {
  id: string;
  /** Comes straight from a request body, so it is checked here. */
  roles: unknown;
}

export type AssignRolesOutput = Result<User, ValidationError | NotFoundError>;

export class AssignRoles implements UseCase<
  AssignRolesInput,
  AssignRolesOutput
> {
  private readonly users: UserRepository;
  private readonly events: EventDispatcher;

  constructor(users: UserRepository, events: EventDispatcher) {
    this.users = users;
    this.events = events;
  }

  async execute(input: AssignRolesInput): Promise<AssignRolesOutput> {
    if (!Array.isArray(input.roles)) {
      return Result.fail(new ValidationError("roles must be a list"));
    }
    const roles = Result.combine(input.roles.map((raw) => Role.create(raw)));
    if (roles.isFail) {
      return Result.fail(new ValidationError(roles.error));
    }

    const user = await this.users.findById(new Id(input.id));
    if (!user) {
      return Result.fail(new NotFoundError(`No user with id ${input.id}`));
    }

    user.assignRoles(roles.value);
    await this.users.save(user);
    await this.events.dispatchFrom(user);

    return Result.ok(user);
  }
}
