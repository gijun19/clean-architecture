import { describe, expect, it } from "vitest";
import { AppError } from "./AppError";

class InsufficientFunds extends AppError {
  readonly shortBy: number;

  constructor(shortBy: number) {
    super(`Short by ${shortBy}`);
    this.shortBy = shortBy;
  }
}

class Wrapped extends AppError {}

describe("AppError", () => {
  it("is a real Error with a message and a stack", () => {
    const error = new InsufficientFunds(5);
    expect(error).toBeInstanceOf(Error);
    expect(error).toBeInstanceOf(AppError);
    expect(error.message).toBe("Short by 5");
    expect(error.stack).toContain("Short by 5");
  });

  it("is named after the concrete class", () => {
    expect(new InsufficientFunds(5).name).toBe("InsufficientFunds");
  });

  it("can be told apart with instanceof and carry its own data", () => {
    const error: AppError = new InsufficientFunds(5);
    expect(error instanceof InsufficientFunds && error.shortBy).toBe(5);
    expect(error).not.toBeInstanceOf(Wrapped);
  });

  it("keeps the original failure as its cause", () => {
    const cause = new Error("connection reset");
    expect(new Wrapped("Could not save", { cause }).cause).toBe(cause);
  });
});
