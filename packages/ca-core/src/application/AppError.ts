/**
 * The base class for failures your application expects and handles, as
 * opposed to bugs. Extend it once per failure so callers can tell them apart
 * with `instanceof`.
 *
 * It is a real `Error`, so it carries a stack trace and can also be thrown.
 */
export abstract class AppError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = new.target.name;
  }
}
