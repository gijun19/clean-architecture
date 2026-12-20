import type { Email } from "../domain/Email.ts";
import type { User, UserId } from "../domain/User.ts";
import type { UserRepository } from "../domain/UserRepository.ts";
import { UserMapper, type UserRow } from "./UserMapper.ts";

type StoredUser = Omit<UserRow, "roles">;

/**
 * Stands in for a database with two tables: users, and one row per role a
 * user holds. Swap it for a database-backed class; nothing inside the other
 * layers has to change.
 */
export class InMemoryUserRepository implements UserRepository {
  private readonly users = new Map<string, StoredUser>();
  private readonly roles = new Map<string, Set<string>>();
  private readonly mapper = new UserMapper();

  /** Every write to the roles table, so a test can see how few there are. */
  readonly roleWrites: string[] = [];

  async findById(id: UserId): Promise<User | null> {
    const stored = this.users.get(id.value);
    return stored ? this.load(stored) : null;
  }

  async findByEmail(email: Email): Promise<User | null> {
    const stored = [...this.users.values()].find(
      (user) => user.email === email.value
    );
    return stored ? this.load(stored) : null;
  }

  async save(user: User): Promise<void> {
    const { id, email, name } = this.mapper.toPersistence(user);
    this.users.set(id, { id, email, name });

    // Write the difference, not the whole list.
    const held = this.roles.get(id) ?? new Set();
    this.roles.set(id, held);
    const { granted, revoked } = user.unsavedRoles;
    for (const role of granted) {
      held.add(role.name);
      this.roleWrites.push(`insert ${role.name}`);
    }
    for (const role of revoked) {
      held.delete(role.name);
      this.roleWrites.push(`delete ${role.name}`);
    }
    user.rolesSaved();
  }

  async delete(id: UserId): Promise<void> {
    this.users.delete(id.value);
    this.roles.delete(id.value);
  }

  private load(stored: StoredUser): User {
    return this.mapper.toDomain({
      ...stored,
      roles: [...(this.roles.get(stored.id) ?? [])],
    });
  }
}
