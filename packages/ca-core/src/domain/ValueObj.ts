const isEqualProp = (a: unknown, b: unknown): boolean => {
  if (a instanceof ValueObj && b instanceof ValueObj) {
    return a.equals(b);
  }
  if (a instanceof Date && b instanceof Date) {
    return a.getTime() === b.getTime();
  }
  return a === b;
};

/**
 * An object defined by its attributes rather than an identity. Two value
 * objects are equal when they are the same class and every prop is equal.
 *
 * Props are compared one level deep: primitives by value, `Date`s by
 * timestamp, nested value objects with their own `equals`, and anything else
 * by reference. The props object is copied and frozen on construction; nested
 * plain objects and arrays are not frozen, so prefer primitives and other
 * value objects as props.
 */
export abstract class ValueObj<T extends object> {
  public readonly props: Readonly<T>;

  constructor(props: T) {
    this.props = Object.freeze({ ...props });
  }

  public equals(vo?: ValueObj<T>): boolean {
    if (vo === null || vo === undefined) {
      return false;
    }
    if (vo.constructor !== this.constructor || vo.props === undefined) {
      return false;
    }

    const a = this.props as Record<string, unknown>;
    const b = vo.props as Record<string, unknown>;
    const keys = Object.keys(a);

    return (
      keys.length === Object.keys(b).length &&
      keys.every((key) => Object.hasOwn(b, key) && isEqualProp(a[key], b[key]))
    );
  }
}
