import { Result } from "./Result";

/**
 * Small validation checks that return a `Result` instead of throwing, for use
 * in value object and entity factories. `name` is the field name used in the
 * error message. Combine several checks with `Result.combine`.
 */
export const Guard = {
  /** Fails for `null` and `undefined`. */
  defined<T>(value: T, name: string): Result<NonNullable<T>> {
    return value === null || value === undefined
      ? Result.fail(`${name} is required`)
      : Result.ok(value);
  },

  /** Fails for an empty or whitespace-only string. */
  notEmpty(value: string, name: string): Result<string> {
    return value.trim().length === 0
      ? Result.fail(`${name} must not be empty`)
      : Result.ok(value);
  },

  /** Fails when the number is outside `min`..`max`, inclusive. */
  inRange(
    value: number,
    min: number,
    max: number,
    name: string
  ): Result<number> {
    return Number.isNaN(value) || value < min || value > max
      ? Result.fail(`${name} must be between ${min} and ${max}`)
      : Result.ok(value);
  },

  /** Fails when the value is not one of `allowed`. */
  oneOf<const T>(
    value: unknown,
    allowed: readonly T[],
    name: string
  ): Result<T> {
    return allowed.includes(value as T)
      ? Result.ok(value as T)
      : Result.fail(`${name} must be one of: ${allowed.join(", ")}`);
  },
};
