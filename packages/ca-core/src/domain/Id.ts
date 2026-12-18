/**
 * The identity of an entity.
 *
 * `Brand` exists only at compile time. It makes ids of different entities
 * incompatible, so an `Id<"User">` cannot be passed where an `Id<"Order">` is
 * expected, at no runtime cost.
 */
export class Id<Brand extends string = string> {
  declare private readonly brand: Brand;

  public readonly value: string;

  /**
   * Wraps an existing id, or generates a random UUID when none is given.
   */
  constructor(value?: string) {
    if (value === "") {
      throw new Error("An Id cannot be an empty string.");
    }
    this.value = value ?? crypto.randomUUID();
  }

  public equals(other?: Id<Brand>): boolean {
    return other instanceof Id && other.value === this.value;
  }

  public toString(): string {
    return this.value;
  }
}
