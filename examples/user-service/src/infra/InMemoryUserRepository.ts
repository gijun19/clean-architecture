import type { Email } from "../domain/Email.ts";
import type { User, UserId } from "../domain/User.ts";
import type { UserRepository } from "../domain/UserRepository.ts";
import { UserMapper, type UserRow } from "./UserMapper.ts";

/** Swap this for a database-backed class; nothing inside it has to change. */
export class InMemoryUserRepository implements UserRepository {
  private readonly rows = new Map<string, UserRow>();
  private readonly mapper = new UserMapper();

  async findById(id: UserId): Promise<User | null> {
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

  async delete(id: UserId): Promise<void> {
    this.rows.delete(id.value);
  }
}
