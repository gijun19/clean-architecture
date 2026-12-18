import { AppError } from "../application/AppError";

/**
 * A small set of common failures. Each is an `AppError`, so a delivery layer
 * can map them to its own vocabulary (an HTTP status, an exit code) with
 * `instanceof`.
 */

/** The thing asked for does not exist. */
export class NotFoundError extends AppError {}

/** The request is well-formed but clashes with current state. */
export class ConflictError extends AppError {}

/** The input is malformed or breaks a business rule. */
export class ValidationError extends AppError {}

/** The caller has not proved who they are. */
export class UnauthorizedError extends AppError {}

/** The caller is known but not allowed to do this. */
export class ForbiddenError extends AppError {}

/** Something failed that nobody planned for; wrap the original as `cause`. */
export class UnexpectedError extends AppError {}
