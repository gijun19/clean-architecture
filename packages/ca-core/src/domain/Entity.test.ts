import { describe, expect, it } from "vitest";
import { Entity } from "./Entity";
import { UniqueEntityId } from "./UniqueEntityId";

interface Props {
  name: string;
}

class User extends Entity<Props> {}
class Order extends Entity<Props> {}

describe("Entity", () => {
  it("generates an id when none is given", () => {
    const user = new User({ name: "Ada" });
    expect(user.uuid).toBeInstanceOf(UniqueEntityId);
    expect(user.uuid.value).not.toBe(new User({ name: "Ada" }).uuid.value);
  });

  it("keeps the id and props it was given", () => {
    const id = new UniqueEntityId("1");
    const user = new User({ name: "Ada" }, id);
    expect(user.uuid).toBe(id);
    expect(user.props).toEqual({ name: "Ada" });
  });

  describe("equals", () => {
    it("is true for the same instance", () => {
      const user = new User({ name: "Ada" });
      expect(user.equals(user)).toBe(true);
    });

    it("is true for the same class and id, whatever the props", () => {
      const a = new User({ name: "Ada" }, new UniqueEntityId("1"));
      const b = new User({ name: "Grace" }, new UniqueEntityId("1"));
      expect(a.equals(b)).toBe(true);
    });

    it("is false for a different id", () => {
      const a = new User({ name: "Ada" }, new UniqueEntityId("1"));
      const b = new User({ name: "Ada" }, new UniqueEntityId("2"));
      expect(a.equals(b)).toBe(false);
    });

    it("is false for a different class with the same id", () => {
      const user = new User({ name: "Ada" }, new UniqueEntityId("1"));
      const order = new Order({ name: "Ada" }, new UniqueEntityId("1"));
      expect(user.equals(order)).toBe(false);
    });

    it("is false for null, undefined and non-entities", () => {
      const user = new User({ name: "Ada" }, new UniqueEntityId("1"));
      expect(user.equals(undefined)).toBe(false);
      expect(user.equals(null as never)).toBe(false);
      expect(
        user.equals({ uuid: new UniqueEntityId("1"), props: {} } as never)
      ).toBe(false);
    });
  });
});
