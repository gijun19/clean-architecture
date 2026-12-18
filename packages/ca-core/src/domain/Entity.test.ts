import { describe, expect, expectTypeOf, it } from "vitest";
import { Entity } from "./Entity";
import { Id } from "./Id";

interface Props {
  name: string;
}

class User extends Entity<Props, "User"> {
  get name(): string {
    return this.props.name;
  }

  rename(name: string): void {
    this.props.name = name;
  }
}

class Order extends Entity<Props, "Order"> {}

describe("Entity", () => {
  it("generates an id when none is given", () => {
    const user = new User({ name: "Ada" });
    expect(user.id).toBeInstanceOf(Id);
    expect(user.id.value).not.toBe(new User({ name: "Ada" }).id.value);
  });

  it("keeps the id it was given", () => {
    const id = new Id<"User">("1");
    expect(new User({ name: "Ada" }, id).id).toBe(id);
  });

  it("exposes state through the subclass, not through public props", () => {
    const user = new User({ name: "Ada" });
    user.rename("Grace");
    expect(user.name).toBe("Grace");
    // @ts-expect-error props is protected
    void user.props;
  });

  it("types its id with the entity's brand", () => {
    expectTypeOf(new User({ name: "Ada" }).id).toEqualTypeOf<Id<"User">>();
    // @ts-expect-error an Order id cannot identify a User
    new User({ name: "Ada" }, new Id<"Order">());
  });

  describe("equals", () => {
    it("is true for the same instance", () => {
      const user = new User({ name: "Ada" });
      expect(user.equals(user)).toBe(true);
    });

    it("is true for the same class and id, whatever the props", () => {
      const a = new User({ name: "Ada" }, new Id("1"));
      const b = new User({ name: "Grace" }, new Id("1"));
      expect(a.equals(b)).toBe(true);
    });

    it("is false for a different id", () => {
      const a = new User({ name: "Ada" }, new Id("1"));
      const b = new User({ name: "Ada" }, new Id("2"));
      expect(a.equals(b)).toBe(false);
    });

    it("is false for a different class with the same id value", () => {
      const user = new User({ name: "Ada" }, new Id("1"));
      const order = new Order({ name: "Ada" }, new Id("1"));
      expect(user.equals(order as never)).toBe(false);
    });

    it("is false for null, undefined and non-entities", () => {
      const user = new User({ name: "Ada" }, new Id("1"));
      expect(user.equals(undefined)).toBe(false);
      expect(user.equals(null as never)).toBe(false);
      expect(user.equals({ id: new Id("1") } as never)).toBe(false);
    });
  });
});
