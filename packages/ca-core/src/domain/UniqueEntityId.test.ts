import { describe, expect, it } from "vitest";
import { UniqueEntityId } from "./UniqueEntityId";

const UUID_V4 =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe("UniqueEntityId", () => {
  it("generates a v4 UUID when no value is given", () => {
    expect(new UniqueEntityId().value).toMatch(UUID_V4);
  });

  it("generates a different id each time", () => {
    expect(new UniqueEntityId().value).not.toBe(new UniqueEntityId().value);
  });

  it("wraps an existing id unchanged", () => {
    expect(new UniqueEntityId("user-42").value).toBe("user-42");
  });

  it("rejects an empty string instead of silently generating an id", () => {
    expect(() => new UniqueEntityId("")).toThrow(/empty string/);
  });

  it("is equal to another id with the same value", () => {
    expect(new UniqueEntityId("a").equals(new UniqueEntityId("a"))).toBe(true);
    expect(new UniqueEntityId("a").equals(new UniqueEntityId("b"))).toBe(false);
  });
});
