import type { Entity } from "./Entity";

/**
 * The persistence contract for one aggregate. The domain and application
 * layers depend on this interface; the infrastructure layer implements it
 * once per storage technology.
 *
 * Extend it with the queries your use cases need:
 *
 * ```ts
 * interface UserRepository extends Repository<User> {
 *   findByEmail(email: Email): Promise<User | null>;
 * }
 * ```
 */
export interface Repository<T extends Entity<unknown, string>> {
  findById(id: T["id"]): Promise<T | null>;
  /** Inserts the aggregate, or replaces the stored one with the same id. */
  save(aggregate: T): Promise<void>;
  delete(id: T["id"]): Promise<void>;
}
