import { describe, expect, it } from "vitest";
import { UnexpectedError } from "./AppError";
import { Result } from "./Result";
import { UseCaseError } from "./UseCaseError";

class DatabaseDown extends UseCaseError {
  constructor() {
    super("The database is unreachable");
  }
}

describe("UseCaseError", () => {
  it("carries its message", () => {
    expect(new DatabaseDown().message).toBe("The database is unreachable");
  });
});

describe("UnexpectedError", () => {
  it("is a failed Result wrapping the error", () => {
    const error = new DatabaseDown();
    const result = UnexpectedError.create(error);

    expect(result).toBeInstanceOf(Result);
    expect(result.isFailure).toBe(true);
    expect(result.error).toBe(error);
  });
});
