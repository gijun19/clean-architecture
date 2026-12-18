import { UniqueEntityId } from "./UniqueEntityId";

/**
 * An object defined by its identity rather than its attributes. Two entities
 * are equal when they are the same class and share the same id.
 */
export abstract class Entity<T> {
  public readonly uuid: UniqueEntityId;
  public readonly props: T;

  constructor(props: T, uuid?: UniqueEntityId) {
    this.uuid = uuid ? uuid : new UniqueEntityId();
    this.props = props;
  }

  public equals(candidate?: Entity<T>): boolean {
    if (candidate === null || candidate === undefined) {
      return false;
    }

    if (this === candidate) {
      return true;
    }

    if (
      !(candidate instanceof Entity) ||
      candidate.constructor !== this.constructor
    ) {
      return false;
    }

    return this.uuid.equals(candidate.uuid);
  }
}
