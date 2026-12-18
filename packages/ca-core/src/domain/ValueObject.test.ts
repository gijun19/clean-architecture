import { describe, expect, it } from "vitest";
import { ValueObject } from "./ValueObject";

interface NameProps {
  value: string;
}

class Email extends ValueObject<NameProps> {}
class Username extends ValueObject<NameProps> {}

class Money extends ValueObject<{ amount: number; currency: string }> {}

class Period extends ValueObject<{ start: Date; end: Date }> {}

class Contact extends ValueObject<{ email: Email; label: string }> {}

class Tagged extends ValueObject<{ tags: string[] }> {}

describe("ValueObject", () => {
  describe("immutability", () => {
    it("freezes its props", () => {
      const email = new Email({ value: "a@b.c" });
      expect(Object.isFrozen(email.props)).toBe(true);
      expect(() => {
        (email.props as NameProps).value = "x";
      }).toThrow(TypeError);
    });

    it("does not freeze the object it was given", () => {
      const input = { value: "a@b.c" };
      new Email(input);
      expect(Object.isFrozen(input)).toBe(false);
    });

    it("is not affected by later changes to the object it was given", () => {
      const input = { value: "a@b.c" };
      const email = new Email(input);
      input.value = "changed";
      expect(email.props.value).toBe("a@b.c");
    });
  });

  describe("equals", () => {
    it("is true for the same class with equal primitive props", () => {
      const a = new Money({ amount: 5, currency: "USD" });
      const b = new Money({ amount: 5, currency: "USD" });
      expect(a.equals(b)).toBe(true);
    });

    it("is false when any prop differs", () => {
      const a = new Money({ amount: 5, currency: "USD" });
      expect(a.equals(new Money({ amount: 6, currency: "USD" }))).toBe(false);
      expect(a.equals(new Money({ amount: 5, currency: "EUR" }))).toBe(false);
    });

    it("is false for a different class with identical props", () => {
      const email = new Email({ value: "ada" });
      const username = new Username({ value: "ada" });
      expect(email.equals(username)).toBe(false);
    });

    it("is false when the other has a different set of keys", () => {
      const a = new Email({ value: "a" });
      const b = new Email({ value: "a", extra: 1 } as NameProps);
      expect(a.equals(b)).toBe(false);
      expect(b.equals(a)).toBe(false);
    });

    it("compares dates by timestamp", () => {
      const a = new Period({ start: new Date(0), end: new Date(1000) });
      const b = new Period({ start: new Date(0), end: new Date(1000) });
      const c = new Period({ start: new Date(0), end: new Date(2000) });
      expect(a.equals(b)).toBe(true);
      expect(a.equals(c)).toBe(false);
    });

    it("compares nested value objects with their own equals", () => {
      const a = new Contact({
        email: new Email({ value: "a@b.c" }),
        label: "work",
      });
      const b = new Contact({
        email: new Email({ value: "a@b.c" }),
        label: "work",
      });
      const c = new Contact({
        email: new Email({ value: "x@y.z" }),
        label: "work",
      });
      expect(a.equals(b)).toBe(true);
      expect(a.equals(c)).toBe(false);
    });

    it("compares other objects and arrays by reference", () => {
      const tags = ["a"];
      expect(new Tagged({ tags }).equals(new Tagged({ tags }))).toBe(true);
      expect(new Tagged({ tags }).equals(new Tagged({ tags: ["a"] }))).toBe(
        false
      );
    });

    it("is false for null and undefined", () => {
      const email = new Email({ value: "a@b.c" });
      expect(email.equals(undefined)).toBe(false);
      expect(email.equals(null as never)).toBe(false);
    });
  });
});
