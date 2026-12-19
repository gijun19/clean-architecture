import { Id, Result, type UseCase } from "@gijun19/ca-core";
import { NotFoundError } from "@gijun19/ca-core/errors";
import type { User } from "../domain/User.ts";
import type { UserRepository } from "../domain/UserRepository.ts";

export interface GetUserInput {
  id: string;
}

export type GetUserOutput = Result<User, NotFoundError>;

export class GetUser implements UseCase<GetUserInput, GetUserOutput> {
  private readonly users: UserRepository;

  constructor(users: UserRepository) {
    this.users = users;
  }

  async execute(input: GetUserInput): Promise<GetUserOutput> {
    const user = await this.users.findById(new Id(input.id));

    return user
      ? Result.ok(user)
      : Result.fail(new NotFoundError(`No user with id ${input.id}`));
  }
}
