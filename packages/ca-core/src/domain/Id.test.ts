import { describe, expect, expectTypeOf, it } from "vitest";
import { Id } from "./Id";

const UUID_V4 =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe("Id", () => {
  it("generates a v4 UUID when no value is given", () => {
    expect(new Id().value).toMatch(UUID_V4);
  });

  it("generates a different id each time", () => {
    expect(new Id().value).not.toBe(new Id().value);
  });

  it("wraps an existing id unchanged", () => {
    expect(new Id("user-42").value).toBe("user-42");
  });

  it("rejects an empty string instead of silently generating an id", () => {
    expect(() => new Id("")).toThrow(/empty string/);
  });

  it("is equal to another id with the same value", () => {
    expect(new Id("a").equals(new Id("a"))).toBe(true);
    expect(new Id("a").equals(new Id("b"))).toBe(false);
  });

  it("is not equal to nothing or to a look-alike object", () => {
    expect(new Id("a").equals(undefined)).toBe(false);
    expect(new Id("a").equals({ value: "a" } as never)).toBe(false);
  });

  it("converts to its value as a string", () => {
    expect(String(new Id("abc"))).toBe("abc");
    expect(`${new Id("abc")}`).toBe("abc");
  });

  it("keeps ids of different entities apart at compile time", () => {
    const userId = new Id<"User">("1");
    const takesOrderId = (id: Id<"Order">) => id.value;

    // @ts-expect-error an Id<"User"> is not an Id<"Order">
    takesOrderId(userId);

    expectTypeOf(userId).toExtend<Id>();
    expectTypeOf<Id<"User">>().not.toExtend<Id<"Order">>();
  });
});
