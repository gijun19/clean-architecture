export interface ResultProps<T, E = string> {
  isSuccess: boolean;
  error?: E;
  value?: T;
}

/**
 * The outcome of an operation that can fail without throwing.
 *
 * `T` is the type of the value on success and `E` the type of the error on
 * failure. A function declared to return `Result<User, string>` can return
 * both `Result.ok(user)` and `Result.fail("reason")`.
 */
export class Result<T, E = string> {
  public readonly isSuccess: boolean;
  public readonly isFailure: boolean;
  public readonly error: E | undefined;
  public readonly value: T | undefined;

  public constructor(opts: ResultProps<T, E>) {
    const { isSuccess, error, value } = opts;
    if (isSuccess && error !== undefined) {
      throw new Error("A successful result cannot contain an error.");
    }
    if (!isSuccess && error === undefined) {
      throw new Error("A failed result must contain an error.");
    }

    this.isSuccess = isSuccess;
    this.isFailure = !isSuccess;
    this.error = error;
    this.value = value;
  }

  public static ok<U = void, F = never>(value?: U): Result<U, F> {
    return new Result<U, F>({ isSuccess: true, value });
  }

  public static fail<F, U = never>(error: F): Result<U, F> {
    return new Result<U, F>({ isSuccess: false, error });
  }
}

/**
 * A value that is one of two types: `Left` by convention carries a failure
 * and `Right` a success. Narrow it with `isLeft()` / `isRight()` or `kind`.
 */
export type Either<L, A> = Left<L, A> | Right<L, A>;

export class Left<L, A> {
  readonly kind = "left" as const;
  readonly value: L;

  constructor(value: L) {
    this.value = value;
  }

  isLeft(): this is Left<L, A> {
    return true;
  }

  isRight(): this is Right<L, A> {
    return false;
  }
}

export class Right<L, A> {
  readonly kind = "right" as const;
  readonly value: A;

  constructor(value: A) {
    this.value = value;
  }

  isLeft(): this is Left<L, A> {
    return false;
  }

  isRight(): this is Right<L, A> {
    return true;
  }
}

export const left = <L, A>(l: L): Either<L, A> => {
  return new Left(l);
};

export const right = <L, A>(a: A): Either<L, A> => {
  return new Right<L, A>(a);
};
