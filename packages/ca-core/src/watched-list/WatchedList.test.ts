import { describe, expect, expectTypeOf, it } from "vitest";
import { Entity } from "../domain/Entity";
import { Id } from "../domain/Id";
import { ValueObject } from "../domain/ValueObject";
import { WatchedList } from "./WatchedList";

class Tag extends ValueObject<{ label: string }> {
  constructor(label: string) {
    super({ label });
  }
}

class Member extends Entity<{ name: string }, "Member"> {
  constructor(name: string, id?: Id<"Member">) {
    super({ name }, id);
  }
}

const state = <T>(list: WatchedList<T>) => ({
  items: list.items,
  added: list.added,
  removed: list.removed,
});

describe("WatchedList", () => {
  it("starts empty when no items are given", () => {
    const list = new WatchedList<string>();

    expect(state(list)).toEqual({ items: [], added: [], removed: [] });
    expect(list.size).toBe(0);
    expect(list.hasChanges).toBe(false);
  });

  it("starts with the given items and no changes", () => {
    const list = new WatchedList(["ddd", "typescript"]);

    expect(state(list)).toEqual({
      items: ["ddd", "typescript"],
      added: [],
      removed: [],
    });
    expect(list.size).toBe(2);
    expect(list.hasChanges).toBe(false);
  });

  it("accepts any iterable and drops duplicates", () => {
    const list = new WatchedList(new Set(["a", "b"]).values());
    const repeated = new WatchedList(["a", "a", "b"]);

    expect(list.items).toEqual(["a", "b"]);
    expect(repeated.items).toEqual(["a", "b"]);
    expect(repeated.hasChanges).toBe(false);
  });

  it("never mutates the array it was given, and hands out copies", () => {
    const initial = ["ddd"];
    const list = new WatchedList(initial);
    list.add("typescript");
    list.remove("ddd");

    expect(initial).toEqual(["ddd"]);

    (list.items as string[]).push("smuggled");
    (list.added as string[]).length = 0;
    (list.removed as string[]).length = 0;

    expect(state(list)).toEqual({
      items: ["typescript"],
      added: ["typescript"],
      removed: ["ddd"],
    });
    expectTypeOf(list.items).toEqualTypeOf<readonly string[]>();
  });

  describe("add", () => {
    it("tracks an added item", () => {
      const list = new WatchedList(["ddd"]);
      list.add("typescript");

      expect(state(list)).toEqual({
        items: ["ddd", "typescript"],
        added: ["typescript"],
        removed: [],
      });
      expect(list.has("typescript")).toBe(true);
      expect(list.hasChanges).toBe(true);
    });

    it("ignores an item that is already in the list", () => {
      const list = new WatchedList(["ddd"]);
      list.add("ddd");
      list.add("typescript");
      list.add("typescript");

      expect(list.items).toEqual(["ddd", "typescript"]);
      expect(list.added).toEqual(["typescript"]);
    });

    it("restores a removed initial item without calling it added", () => {
      const list = new WatchedList(["ddd"]);
      list.remove("ddd");
      list.add("ddd");

      expect(state(list)).toEqual({ items: ["ddd"], added: [], removed: [] });
      expect(list.hasChanges).toBe(false);
    });
  });

  describe("remove", () => {
    it("tracks a removed initial item", () => {
      const list = new WatchedList(["ddd", "typescript"]);
      list.remove("ddd");

      expect(state(list)).toEqual({
        items: ["typescript"],
        added: [],
        removed: ["ddd"],
      });
      expect(list.has("ddd")).toBe(false);
      expect(list.hasChanges).toBe(true);
    });

    it("forgets an item that was added and then removed", () => {
      const list = new WatchedList(["ddd"]);
      list.add("typescript");
      list.remove("typescript");

      expect(state(list)).toEqual({ items: ["ddd"], added: [], removed: [] });
    });

    it("ignores an item that was never in the list, and repeats", () => {
      const list = new WatchedList(["ddd"]);
      list.remove("node");
      list.remove("ddd");
      list.remove("ddd");

      expect(list.removed).toEqual(["ddd"]);
    });

    it("reports a re-added item as added after add, remove, add", () => {
      const list = new WatchedList(["ddd"]);
      list.add("typescript");
      list.remove("typescript");
      list.add("typescript");

      expect(list.added).toEqual(["typescript"]);
    });
  });

  describe("replace", () => {
    it("reports only the real difference", () => {
      const list = new WatchedList(["a", "b", "c"]);
      list.replace(["c", "d", "a", "d"]);

      expect(state(list)).toEqual({
        items: ["a", "c", "d"],
        added: ["d"],
        removed: ["b"],
      });
    });

    it("keeps the instances already in the list", () => {
      const original = new Tag("ddd");
      const list = new WatchedList([original]);
      list.replace([new Tag("ddd"), new Tag("node")]);

      expect(list.items[0]).toBe(original);
      expect(list.added).toEqual([new Tag("node")]);
    });

    it("empties the list when given nothing", () => {
      const list = new WatchedList(["a", "b"]);
      list.replace([]);

      expect(state(list)).toEqual({
        items: [],
        added: [],
        removed: ["a", "b"],
      });
    });
  });

  describe("commit", () => {
    it("makes the current items the new baseline", () => {
      const list = new WatchedList(["a", "b"]);
      list.add("c");
      list.remove("a");
      list.commit();

      expect(state(list)).toEqual({
        items: ["b", "c"],
        added: [],
        removed: [],
      });
      expect(list.hasChanges).toBe(false);

      list.remove("c");
      list.add("a");

      expect(state(list)).toEqual({
        items: ["b", "a"],
        added: ["a"],
        removed: ["c"],
      });
    });
  });

  describe("sameness", () => {
    it("compares value objects with equals", () => {
      const list = new WatchedList([new Tag("ddd")]);
      list.add(new Tag("ddd"));
      list.add(new Tag("node"));

      expect(list.size).toBe(2);
      expect(list.has(new Tag("node"))).toBe(true);

      list.remove(new Tag("ddd"));

      expect(list.removed).toEqual([new Tag("ddd")]);
    });

    it("compares entities by identity, whatever their props", () => {
      const ada = new Member("Ada");
      const list = new WatchedList([ada]);

      expect(list.has(new Member("Ada Lovelace", ada.id))).toBe(true);
      expect(list.has(new Member("Ada"))).toBe(false);
    });

    it("compares everything else by reference", () => {
      const plain = { id: 1 };
      const list = new WatchedList<unknown>([plain, null, 1]);

      expect(list.has(plain)).toBe(true);
      expect(list.has({ id: 1 })).toBe(false);
      expect(list.has(null)).toBe(true);
      expect(list.has(1)).toBe(true);
      expect(list.has({ equals: "not a function" })).toBe(false);
    });

    it("can be overridden by a subclass", () => {
      interface Row {
        id: number;
        label: string;
      }
      class Rows extends WatchedList<Row> {
        protected override isSame(a: Row, b: Row): boolean {
          return a.id === b.id;
        }
      }

      const rows = new Rows([{ id: 1, label: "one" }]);
      rows.add({ id: 1, label: "renamed" });
      rows.add({ id: 2, label: "two" });

      expect(rows.items).toEqual([
        { id: 1, label: "one" },
        { id: 2, label: "two" },
      ]);
      expect(rows.added).toEqual([{ id: 2, label: "two" }]);
    });
  });
});
