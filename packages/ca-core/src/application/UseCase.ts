/**
 * One application action: it takes an input, coordinates the domain, and
 * returns an output. A use case that takes no input is a
 * `UseCase<void, Output>`.
 */
export interface UseCase<Input, Output> {
  execute(input: Input): Output | Promise<Output>;
}
