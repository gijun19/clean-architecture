import { describe, expect, it } from "vitest";
import { AppError } from "../application/AppError";
import * as errors from "./index";

describe("errors", () => {
  it.each(Object.entries(errors))(
    "%s is an AppError named after itself",
    (name, ErrorClass) => {
      const error = new ErrorClass("message");
      expect(error).toBeInstanceOf(AppError);
      expect(error.name).toBe(name);
      expect(error.message).toBe("message");
    }
  );

  it("can be told apart", () => {
    const error: AppError = new errors.NotFoundError("No such user");
    expect(error).toBeInstanceOf(errors.NotFoundError);
    expect(error).not.toBeInstanceOf(errors.ConflictError);
  });

  it("wraps an unplanned failure as the cause of an UnexpectedError", () => {
    const cause = new TypeError("x is not a function");
    const error = new errors.UnexpectedError("Something broke", { cause });
    expect(error.cause).toBe(cause);
  });
});
