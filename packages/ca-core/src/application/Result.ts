/**
 * The outcome of an operation that can fail without throwing: either an `Ok`
 * holding a value or a `Fail` holding an error.
 *
 * Check `isOk` (or `isFail`) and the compiler narrows the rest:
 *
 * ```ts
 * const result = Email.create(input);
 * if (result.isFail) return result.error; // string
 * result.value; // Email
 * ```
 */
export type Result<T, E = string> = Ok<T> | Fail<E>;

export class Ok<T> {
  public readonly isOk = true as const;
  public readonly isFail = false as const;
  public readonly value: T;

  constructor(value: T) {
    this.value = value;
  }

  /** Transforms the value; a failure passes through untouched. */
  public map<U>(fn: (value: T) => U): Ok<U> {
    return new Ok(fn(this.value));
  }

  /** Chains another operation that can itself fail. */
  public andThen<U, F>(fn: (value: T) => Result<U, F>): Result<U, F> {
    return fn(this.value);
  }

  /** Returns the value, or throws the error if this is a failure. */
  public unwrap(): T {
    return this.value;
  }

  /** Returns the value, or `fallback` if this is a failure. */
  public unwrapOr(fallback: unknown): T;
  public unwrapOr(): T {
    return this.value;
  }
}

export class Fail<E = string> {
  public readonly isOk = false as const;
  public readonly isFail = true as const;
  public readonly error: E;

  constructor(error: E) {
    this.error = error;
  }

  /** Transforms the value; a failure passes through untouched. */
  public map(fn: (value: never) => unknown): Fail<E>;
  public map(): Fail<E> {
    return this;
  }

  /** Chains another operation that can itself fail. */
  public andThen(fn: (value: never) => unknown): Fail<E>;
  public andThen(): Fail<E> {
    return this;
  }

  /** Returns the value, or throws the error if this is a failure. */
  public unwrap(): never {
    throw this.error instanceof Error
      ? this.error
      : new Error(String(this.error));
  }

  /** Returns the value, or `fallback` if this is a failure. */
  public unwrapOr<U>(fallback: U): U {
    return fallback;
  }
}

type ValueOf<R> = R extends Ok<infer T> ? T : never;
type ErrorOf<R> = R extends Fail<infer E> ? E : never;

function ok(): Ok<void>;
function ok<T>(value: T): Ok<T>;
function ok<T>(value?: T): Ok<T | undefined> {
  return new Ok(value);
}

function fail<E>(error: E): Fail<E> {
  return new Fail(error);
}

/**
 * Turns several results into one: the first failure if there is one,
 * otherwise an `Ok` holding every value in order.
 */
function combine<const R extends readonly Result<unknown, unknown>[]>(
  results: R
): Result<{ -readonly [K in keyof R]: ValueOf<R[K]> }, ErrorOf<R[number]>> {
  const values: unknown[] = [];
  for (const result of results) {
    if (result.isFail) {
      return new Fail(result.error as ErrorOf<R[number]>);
    }
    values.push(result.value);
  }
  return new Ok(values as { -readonly [K in keyof R]: ValueOf<R[K]> });
}

export const Result = { ok, fail, combine };
