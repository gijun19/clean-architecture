import { describe, expect, expectTypeOf, it } from "vitest";
import { Guard } from "./Guard";
import { Result } from "./Result";

describe("Guard", () => {
  describe("defined", () => {
    it.each([0, "", false, [], {}])("accepts %j", (value) => {
      expect(Guard.defined(value, "field")).toEqual(Result.ok(value));
    });

    it.each([null, undefined])("rejects %j", (value) => {
      expect(Guard.defined(value, "name")).toEqual(
        Result.fail("name is required")
      );
    });

    it("removes null and undefined from the type", () => {
      const value = "x" as string | null | undefined;
      expectTypeOf(Guard.defined(value, "f")).toEqualTypeOf<Result<string>>();
    });
  });

  describe("notEmpty", () => {
    it("accepts a string with content and returns it unchanged", () => {
      expect(Guard.notEmpty(" Ada ", "name")).toEqual(Result.ok(" Ada "));
    });

    it.each(["", "   ", "\n\t"])("rejects %j", (value) => {
      expect(Guard.notEmpty(value, "name")).toEqual(
        Result.fail("name must not be empty")
      );
    });
  });

  describe("inRange", () => {
    it.each([1, 5, 10])("accepts %d within 1..10 inclusive", (value) => {
      expect(Guard.inRange(value, 1, 10, "quantity")).toEqual(Result.ok(value));
    });

    it.each([0, 11, Number.NaN])("rejects %d outside 1..10", (value) => {
      expect(Guard.inRange(value, 1, 10, "quantity")).toEqual(
        Result.fail("quantity must be between 1 and 10")
      );
    });
  });

  describe("oneOf", () => {
    const roles = ["admin", "member"] as const;

    it("accepts an allowed value and narrows its type", () => {
      const result = Guard.oneOf("admin" as string, roles, "role");
      expect(result).toEqual(Result.ok("admin"));
      expectTypeOf(result).toEqualTypeOf<Result<"admin" | "member">>();
    });

    it("rejects anything else and lists the options", () => {
      expect(Guard.oneOf("owner", roles, "role")).toEqual(
        Result.fail("role must be one of: admin, member")
      );
    });
  });

  it("composes with Result.combine", () => {
    const result = Result.combine([
      Guard.notEmpty("Ada", "name"),
      Guard.inRange(200, 0, 150, "age"),
    ]);
    expect(result).toEqual(Result.fail("age must be between 0 and 150"));
  });
});
