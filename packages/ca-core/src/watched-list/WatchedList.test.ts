import { describe, expect, it } from "vitest";
import { WatchedList } from "./WatchedList";

interface Tag {
  id: number;
  label: string;
}

class Tags extends WatchedList<Tag> {
  compareItems(a: Tag, b: Tag): boolean {
    return a.id === b.id;
  }
}

const ddd: Tag = { id: 1, label: "ddd" };
const ts: Tag = { id: 2, label: "typescript" };
const node: Tag = { id: 3, label: "node" };

describe("WatchedList", () => {
  it("starts empty when no items are given", () => {
    const tags = new Tags();
    expect(tags.getItems()).toEqual([]);
    expect(tags.getNewItems()).toEqual([]);
    expect(tags.getRemovedItems()).toEqual([]);
  });

  it("starts with the given items and nothing new or removed", () => {
    const tags = new Tags([ddd, ts]);
    expect(tags.getItems()).toEqual([ddd, ts]);
    expect(tags.getNewItems()).toEqual([]);
    expect(tags.getRemovedItems()).toEqual([]);
  });

  it("never mutates the array it was given", () => {
    const initial = [ddd];
    const tags = new Tags(initial);
    tags.add(ts);
    tags.remove(ddd);
    expect(initial).toEqual([ddd]);
  });

  it("uses compareItems, not reference identity", () => {
    const tags = new Tags([ddd]);
    expect(tags.exists({ id: 1, label: "renamed" })).toBe(true);
    expect(tags.exists(ts)).toBe(false);
  });

  describe("add", () => {
    it("tracks an added item as new", () => {
      const tags = new Tags([ddd]);
      tags.add(ts);
      expect(tags.getItems()).toEqual([ddd, ts]);
      expect(tags.getNewItems()).toEqual([ts]);
    });

    it("ignores an item that is already in the list", () => {
      const tags = new Tags([ddd]);
      tags.add(ddd);
      tags.add(ts);
      tags.add(ts);
      expect(tags.getItems()).toEqual([ddd, ts]);
      expect(tags.getNewItems()).toEqual([ts]);
    });

    it("restores a removed initial item without marking it new", () => {
      const tags = new Tags([ddd]);
      tags.remove(ddd);
      tags.add(ddd);
      expect(tags.getItems()).toEqual([ddd]);
      expect(tags.getNewItems()).toEqual([]);
      expect(tags.getRemovedItems()).toEqual([]);
    });
  });

  describe("remove", () => {
    it("tracks a removed initial item", () => {
      const tags = new Tags([ddd, ts]);
      tags.remove(ddd);
      expect(tags.getItems()).toEqual([ts]);
      expect(tags.getRemovedItems()).toEqual([ddd]);
    });

    it("forgets an item that was added and then removed", () => {
      const tags = new Tags([ddd]);
      tags.add(ts);
      tags.remove(ts);
      expect(tags.getItems()).toEqual([ddd]);
      expect(tags.getNewItems()).toEqual([]);
      expect(tags.getRemovedItems()).toEqual([]);
    });

    it("does not record an item that was never in the list", () => {
      const tags = new Tags([ddd]);
      tags.remove(node);
      expect(tags.getRemovedItems()).toEqual([]);
    });

    it("records a removal only once", () => {
      const tags = new Tags([ddd]);
      tags.remove(ddd);
      tags.remove(ddd);
      expect(tags.getRemovedItems()).toEqual([ddd]);
    });
  });

  it("still reports a re-added item as new after add, remove, add", () => {
    const tags = new Tags([ddd]);
    tags.add(ts);
    tags.remove(ts);
    tags.add(ts);
    expect(tags.getItems()).toEqual([ddd, ts]);
    expect(tags.getNewItems()).toEqual([ts]);
  });
});
