import { describe, expect, it } from "vitest";
import * as adapters from "./adapters/index";
import * as errors from "./errors/index";
import * as events from "./events/index";
import * as expressEntry from "./express/index";
import * as core from "./index";
import * as watchedList from "./watched-list/index";

/**
 * Pins the public surface of every entry point. A failure here means the
 * public API changed: update the README, the changelog and this list
 * together.
 */
describe("public API", () => {
  it("core exports the bare bones", () => {
    expect(Object.keys(core).sort()).toEqual([
      "AggregateRoot",
      "AppError",
      "Entity",
      "Fail",
      "Guard",
      "Id",
      "Ok",
      "Result",
      "ValueObject",
    ]);
  });

  it("/events exports the dispatcher", () => {
    expect(Object.keys(events)).toEqual(["EventDispatcher"]);
  });

  it("/errors exports the common failures", () => {
    expect(Object.keys(errors).sort()).toEqual([
      "ConflictError",
      "ForbiddenError",
      "NotFoundError",
      "UnauthorizedError",
      "UnexpectedError",
      "ValidationError",
    ]);
  });

  it("/watched-list exports WatchedList", () => {
    expect(Object.keys(watchedList)).toEqual(["WatchedList"]);
  });

  it("/adapters exports only types", () => {
    expect(Object.keys(adapters)).toEqual([]);
  });

  it("/express exports the Express glue", () => {
    expect(Object.keys(expressEntry).sort()).toEqual([
      "defaultStatusRules",
      "errorHandler",
      "errorResponse",
      "statusFor",
      "toHandler",
    ]);
  });
});
