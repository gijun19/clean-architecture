import { describe, expect, it } from "vitest";
import { shallowEqualArrays, shallowEqualObjects } from "./shallowEqual";

describe("shallowEqualObjects", () => {
  it("is true for the same reference", () => {
    const obj = { a: 1 };
    expect(shallowEqualObjects(obj, obj)).toBe(true);
  });

  it("is true for equal keys and values", () => {
    expect(shallowEqualObjects({ a: 1, b: "x" }, { a: 1, b: "x" })).toBe(true);
  });

  it("is false when a value differs", () => {
    expect(shallowEqualObjects({ a: 1 }, { a: 2 })).toBe(false);
  });

  it("is false when the key counts differ", () => {
    expect(shallowEqualObjects({ a: 1 }, { a: 1, b: 2 })).toBe(false);
  });

  it("is false when a key is missing, even if the value is undefined", () => {
    expect(shallowEqualObjects({ a: undefined }, { b: undefined })).toBe(false);
  });

  it("compares nested objects by reference", () => {
    const nested = { x: 1 };
    expect(shallowEqualObjects({ a: nested }, { a: nested })).toBe(true);
    expect(shallowEqualObjects({ a: { x: 1 } }, { a: { x: 1 } })).toBe(false);
  });

  it("is false when either side is null", () => {
    expect(shallowEqualObjects(null as never, {})).toBe(false);
    expect(shallowEqualObjects({}, null as never)).toBe(false);
  });

  it("treats missing arguments as empty objects", () => {
    expect(shallowEqualObjects()).toBe(true);
    expect(shallowEqualObjects({ a: 1 })).toBe(false);
  });
});

describe("shallowEqualArrays", () => {
  it("is true for the same reference", () => {
    const arr = [1, 2];
    expect(shallowEqualArrays(arr, arr)).toBe(true);
  });

  it("is true for equal items in the same order", () => {
    expect(shallowEqualArrays([1, "a", true], [1, "a", true])).toBe(true);
  });

  it("is false for a different order or length", () => {
    expect(shallowEqualArrays([1, 2], [2, 1])).toBe(false);
    expect(shallowEqualArrays([1, 2], [1, 2, 3])).toBe(false);
  });

  it("compares nested items by reference", () => {
    expect(shallowEqualArrays([{ a: 1 }], [{ a: 1 }])).toBe(false);
  });

  it("is false when either side is null", () => {
    expect(shallowEqualArrays(null as never, [])).toBe(false);
    expect(shallowEqualArrays([], null as never)).toBe(false);
  });

  it("treats missing arguments as empty arrays", () => {
    expect(shallowEqualArrays()).toBe(true);
    expect(shallowEqualArrays([1])).toBe(false);
  });
});
