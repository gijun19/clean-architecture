import { describe, expect, expectTypeOf, it } from "vitest";
import { Left, Result, Right, left, right, type Either } from "./Result";

describe("Result", () => {
  describe("ok", () => {
    it("is a success carrying the value", () => {
      const result = Result.ok("value");
      expect(result.isSuccess).toBe(true);
      expect(result.isFailure).toBe(false);
      expect(result.value).toBe("value");
      expect(result.error).toBeUndefined();
    });

    it.each([0, "", false, null])("keeps the falsy value %j", (value) => {
      expect(Result.ok(value).value).toBe(value);
    });

    it("can be called without a value", () => {
      const result = Result.ok();
      expect(result.isSuccess).toBe(true);
      expect(result.value).toBeUndefined();
    });
  });

  describe("fail", () => {
    it("is a failure carrying the error", () => {
      const result = Result.fail("reason");
      expect(result.isSuccess).toBe(false);
      expect(result.isFailure).toBe(true);
      expect(result.error).toBe("reason");
      expect(result.value).toBeUndefined();
    });

    it.each([0, "", false, null])("accepts the falsy error %j", (error) => {
      expect(Result.fail(error).error).toBe(error);
    });

    it("accepts any error type", () => {
      const error = new Error("boom");
      expect(Result.fail(error).error).toBe(error);
    });
  });

  describe("constructor", () => {
    it("rejects a success that carries an error", () => {
      expect(() => new Result({ isSuccess: true, error: "x" })).toThrow(
        /successful result cannot contain an error/
      );
    });

    it("rejects a failure without an error", () => {
      expect(() => new Result({ isSuccess: false })).toThrow(
        /failed result must contain an error/
      );
    });
  });

  describe("types", () => {
    it("lets one function return both ok and fail", () => {
      const parse = (raw: string): Result<number> => {
        const n = Number(raw);
        return Number.isNaN(n)
          ? Result.fail(`${raw} is not a number`)
          : Result.ok(n);
      };

      expect(parse("42").value).toBe(42);
      expect(parse("x").error).toBe("x is not a number");
      expectTypeOf(parse("1").value).toEqualTypeOf<number | undefined>();
      expectTypeOf(parse("1").error).toEqualTypeOf<string | undefined>();
    });

    it("types a custom error separately from the value", () => {
      class NotFound {
        readonly code = 404;
      }
      const find = (id: string): Result<{ id: string }, NotFound> =>
        id === "1" ? Result.ok({ id }) : Result.fail(new NotFound());

      expectTypeOf(find("1").value).toEqualTypeOf<{ id: string } | undefined>();
      expectTypeOf(find("1").error).toEqualTypeOf<NotFound | undefined>();
      expect(find("2").error?.code).toBe(404);
    });
  });
});

describe("Either", () => {
  it("left carries the failure value", () => {
    const either = left<string, number>("nope");
    expect(either).toBeInstanceOf(Left);
    expect(either.isLeft()).toBe(true);
    expect(either.isRight()).toBe(false);
    expect(either.kind).toBe("left");
    expect(either.value).toBe("nope");
  });

  it("right carries the success value", () => {
    const either = right<string, number>(42);
    expect(either).toBeInstanceOf(Right);
    expect(either.isRight()).toBe(true);
    expect(either.isLeft()).toBe(false);
    expect(either.kind).toBe("right");
    expect(either.value).toBe(42);
  });

  it("narrows with isLeft and isRight", () => {
    const either: Either<Error, number> = right(42);

    if (either.isLeft()) {
      expectTypeOf(either.value).toEqualTypeOf<Error>();
    } else {
      expectTypeOf(either.value).toEqualTypeOf<number>();
    }
  });

  it("narrows even when both sides have the same type", () => {
    const either: Either<string, string> = left("failure");

    if (either.isLeft()) {
      expectTypeOf(either).toEqualTypeOf<Left<string, string>>();
      expect(either.value).toBe("failure");
    } else {
      expectTypeOf(either).toEqualTypeOf<Right<string, string>>();
      expect.unreachable();
    }
  });

  it("narrows on the kind discriminant", () => {
    const either: Either<string, number> = right(1);

    if (either.kind === "right") {
      expectTypeOf(either.value).toEqualTypeOf<number>();
    } else {
      expectTypeOf(either.value).toEqualTypeOf<string>();
    }
  });
});
