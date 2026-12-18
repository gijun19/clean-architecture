import { describe, expect, expectTypeOf, it } from "vitest";
import { Fail, Ok, Result } from "./Result";

const parse = (raw: string): Result<number> => {
  const n = Number(raw);
  return Number.isNaN(n) ? Result.fail(`${raw} is not a number`) : Result.ok(n);
};

describe("Result", () => {
  describe("ok", () => {
    it("is an Ok carrying the value", () => {
      const result = Result.ok("value");
      expect(result).toBeInstanceOf(Ok);
      expect(result.isOk).toBe(true);
      expect(result.isFail).toBe(false);
      expect(result.value).toBe("value");
    });

    it.each([0, "", false, null])("keeps the falsy value %j", (value) => {
      expect(Result.ok(value).value).toBe(value);
    });

    it("can be called without a value", () => {
      const result = Result.ok();
      expect(result.isOk).toBe(true);
      expectTypeOf(result).toEqualTypeOf<Ok<void>>();
    });
  });

  describe("fail", () => {
    it("is a Fail carrying the error", () => {
      const result = Result.fail("reason");
      expect(result).toBeInstanceOf(Fail);
      expect(result.isOk).toBe(false);
      expect(result.isFail).toBe(true);
      expect(result.error).toBe("reason");
    });

    it.each([0, "", false, null])("keeps the falsy error %j", (error) => {
      expect(Result.fail(error).error).toBe(error);
    });
  });

  describe("narrowing", () => {
    it("lets one function return both ok and fail", () => {
      expect(parse("42")).toEqual(Result.ok(42));
      expect(parse("x")).toEqual(Result.fail("x is not a number"));
    });

    it("narrows to the value on isOk and the error otherwise", () => {
      const result = parse("42");

      if (result.isOk) {
        expectTypeOf(result.value).toEqualTypeOf<number>();
        expect(result.value).toBe(42);
      } else {
        expectTypeOf(result.error).toEqualTypeOf<string>();
        expect.unreachable();
      }
    });

    it("narrows on isFail as an early return", () => {
      const result = parse("x");

      if (result.isFail) {
        expectTypeOf(result.error).toEqualTypeOf<string>();
        expect(result.error).toBe("x is not a number");
        return;
      }

      expectTypeOf(result.value).toEqualTypeOf<number>();
      expect.unreachable();
    });

    it("types a custom error separately from the value", () => {
      class NotFound {
        readonly code = 404;
      }
      const find = (id: string): Result<{ id: string }, NotFound> =>
        id === "1" ? Result.ok({ id }) : Result.fail(new NotFound());

      const result = find("2");
      expect(result.isFail && result.error.code).toBe(404);
    });
  });

  describe("map", () => {
    it("transforms the value of an Ok", () => {
      expect(parse("2").map((n) => n * 10)).toEqual(Result.ok(20));
    });

    it("passes a Fail through without calling the function", () => {
      const result = parse("x").map(() => {
        throw new Error("must not be called");
      });
      expect(result).toEqual(Result.fail("x is not a number"));
    });

    it("changes the value type and keeps the error type", () => {
      const result: Result<string> = parse("2").map(String);
      expect(result).toEqual(Result.ok("2"));
    });
  });

  describe("andThen", () => {
    const positive = (n: number): Result<number, RangeError> =>
      n > 0 ? Result.ok(n) : Result.fail(new RangeError("not positive"));

    it("chains a second operation onto an Ok", () => {
      expect(parse("5").andThen(positive)).toEqual(Result.ok(5));
    });

    it("returns the second operation's failure", () => {
      const result = parse("-5").andThen(positive);
      expect(result.isFail && result.error).toBeInstanceOf(RangeError);
    });

    it("short-circuits on the first failure", () => {
      const result = parse("x").andThen(() => {
        throw new Error("must not be called");
      });
      expect(result).toEqual(Result.fail("x is not a number"));
    });

    it("collects both error types", () => {
      const result: Result<number, string | RangeError> =
        parse("5").andThen(positive);

      if (result.isFail) {
        expectTypeOf(result.error).toEqualTypeOf<string | RangeError>();
      } else {
        expectTypeOf(result.value).toEqualTypeOf<number>();
      }
    });
  });

  describe("unwrap", () => {
    it("returns the value of an Ok", () => {
      expect(parse("7").unwrap()).toBe(7);
    });

    it("throws an Error error as is", () => {
      const error = new RangeError("boom");
      expect(() => Result.fail(error).unwrap()).toThrow(error);
    });

    it("wraps a non-Error error in an Error", () => {
      expect(() => parse("x").unwrap()).toThrow(new Error("x is not a number"));
    });
  });

  describe("unwrapOr", () => {
    it("returns the value of an Ok", () => {
      expect(parse("7").unwrapOr(0)).toBe(7);
    });

    it("returns the fallback for a Fail", () => {
      expect(parse("x").unwrapOr(0)).toBe(0);
    });
  });

  describe("combine", () => {
    it("returns every value in order when all succeed", () => {
      const result = Result.combine([parse("1"), Result.ok("two")]);
      expect(result).toEqual(Result.ok([1, "two"]));
    });

    it("returns the first failure", () => {
      const result = Result.combine([
        parse("1"),
        parse("x"),
        Result.fail("later"),
      ]);
      expect(result).toEqual(Result.fail("x is not a number"));
    });

    it("succeeds with an empty list", () => {
      expect(Result.combine([])).toEqual(Result.ok([]));
    });

    it("types the values as a tuple and the errors as a union", () => {
      const result = Result.combine([
        parse("1"),
        Result.ok("two") as Result<string, RangeError>,
      ]);

      if (result.isOk) {
        expectTypeOf(result.value).toEqualTypeOf<[number, string]>();
      } else {
        expectTypeOf(result.error).toEqualTypeOf<string | RangeError>();
      }
    });
  });

  it("lets a narrowed failure be returned as a different Result type", () => {
    const double = (raw: string): Result<string> => {
      const parsed = parse(raw);
      if (parsed.isFail) return parsed;
      return Result.ok(String(parsed.value * 2));
    };

    expect(double("4")).toEqual(Result.ok("8"));
    expect(double("x")).toEqual(Result.fail("x is not a number"));
  });
});
