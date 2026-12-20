import { Id } from "@gijun19/ca-core";
import type { Mapper } from "@gijun19/ca-core/adapters";
import { Email } from "../domain/Email.ts";
import { Role } from "../domain/Role.ts";
import { User } from "../domain/User.ts";

export interface UserRow {
  id: string;
  email: string;
  name: string;
  roles: string[];
}

export class UserMapper implements Mapper<User, UserRow> {
  toPersistence(user: User): UserRow {
    return {
      id: user.id.value,
      email: user.email.value,
      name: user.name,
      roles: user.roles.map((role) => role.name),
    };
  }

  toDomain(row: UserRow): User {
    return User.restore(
      {
        email: Email.create(row.email).unwrap(),
        name: row.name,
        roles: row.roles.map((role) => Role.create(role).unwrap()),
      },
      new Id(row.id)
    );
  }
}
