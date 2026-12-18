import { Id } from "./Id";

/**
 * An object defined by its identity rather than its attributes. Two entities
 * are equal when they are the same class and share the same id, whatever
 * their props.
 *
 * `props` is protected: expose what callers need through getters and change
 * state through methods that enforce the entity's rules.
 */
export abstract class Entity<Props, Brand extends string = string> {
  public readonly id: Id<Brand>;
  protected readonly props: Props;

  constructor(props: Props, id?: Id<Brand>) {
    this.id = id ?? new Id<Brand>();
    this.props = props;
  }

  public equals(other?: Entity<Props, Brand>): boolean {
    if (other === null || other === undefined) {
      return false;
    }
    if (this === other) {
      return true;
    }
    if (!(other instanceof Entity) || other.constructor !== this.constructor) {
      return false;
    }
    return this.id.equals(other.id);
  }
}
