/**
 * One application action. `T` is the input and `U` the output; a use case
 * that takes no input is a `UseCase<void, U>`.
 */
export interface UseCase<T, U> {
  execute(payload: T): Promise<U> | U;
}
