/**
 * The persistence contract for an aggregate. Depend on this type in use
 * cases and implement it once per storage technology.
 */
export abstract class BaseRepo<T> {
  public abstract exists(entity: T): Promise<boolean>;
  public abstract saveOne(entity: T): Promise<T>;
  public abstract saveMany(entities: T[]): Promise<T[]>;
}
