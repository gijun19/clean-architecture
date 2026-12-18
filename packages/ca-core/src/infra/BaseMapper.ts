/**
 * Translates between a domain object `T` and its stored representation `U`.
 */
export abstract class BaseMapper<T, U = unknown> {
  public abstract toPersistence(entity: T): U;
  public abstract toDomain(raw: U): T;
}
