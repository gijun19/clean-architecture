/**
 * Glue between the building blocks and Express. Optional: nothing else in
 * the library imports this entry, and it uses Express for its types only, so
 * it adds no runtime dependency.
 */
import type {
  ErrorRequestHandler,
  Request,
  RequestHandler,
  Response,
} from "express";
import type { Controller } from "../adapters/index";
import { AppError } from "../application/AppError";
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
  ValidationError,
} from "../errors/index";

/** What a controller returns for `toHandler` to send. */
export interface HttpResponse {
  status: number;
  /** Sent as JSON. Leave it out for an empty response. */
  body?: unknown;
  headers?: Record<string, string>;
}

/** An error class and the HTTP status it maps to. */
export type StatusRule = readonly [
  errorClass: abstract new (...args: never[]) => Error,
  status: number,
];

/** The statuses for the classes in `/errors`. Anything else is a 500. */
export const defaultStatusRules: readonly StatusRule[] = [
  [ValidationError, 400],
  [UnauthorizedError, 401],
  [ForbiddenError, 403],
  [NotFoundError, 404],
  [ConflictError, 409],
];

/**
 * The HTTP status for an error: the first rule whose class the error is an
 * instance of, or 500. To add your own, put them in front of the defaults:
 * `statusFor(error, [[PaymentRequired, 402], ...defaultStatusRules])`.
 */
export function statusFor(
  error: unknown,
  rules: readonly StatusRule[] = defaultStatusRules
): number {
  const rule = rules.find(([errorClass]) => error instanceof errorClass);
  return rule ? rule[1] : 500;
}

/**
 * The response for a failure: `{ error: message }` with the status from
 * `statusFor`. A 500 never carries the error's own message, which may hold
 * internals.
 */
export function errorResponse(
  error: unknown,
  rules?: readonly StatusRule[]
): HttpResponse {
  const status = statusFor(error, rules);
  const message =
    status < 500 && error instanceof Error
      ? error.message
      : "Internal Server Error";
  return { status, body: { error: message } };
}

/**
 * Turns a `Controller` into an Express route handler. `toInput` builds the
 * controller's input from the request; by default it is the parsed body.
 * Whatever the controller throws is passed to Express's error handling.
 */
export function toHandler<Input>(
  controller: Controller<Input, HttpResponse>,
  toInput: (req: Request) => Input = (req) => req.body as Input
): RequestHandler {
  return async (req, res, next) => {
    try {
      send(res, await controller.handle(toInput(req)));
    } catch (error) {
      next(error);
    }
  };
}

/**
 * Express error middleware for `AppError`s that were thrown instead of
 * returned. Register it after your routes. Anything that is not an
 * `AppError` is a bug, and is left to the next error handler.
 */
export function errorHandler(
  rules?: readonly StatusRule[]
): ErrorRequestHandler {
  return (error, _req, res, next) => {
    if (res.headersSent || !(error instanceof AppError)) {
      next(error);
      return;
    }
    send(res, errorResponse(error, rules));
  };
}

function send(res: Response, response: HttpResponse): void {
  if (response.headers) res.set(response.headers);
  res.status(response.status);
  if (response.body === undefined) {
    res.end();
  } else {
    res.json(response.body);
  }
}
