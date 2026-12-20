/**
 * A collection for an aggregate's children that remembers what it held when
 * it was loaded, so a repository can write only the difference: insert
 * `added`, delete `removed`, then `commit()`.
 *
 * Items are the same when they are identical (`===`) or when the first has
 * an `equals` method that accepts the second, which covers primitives,
 * entities and value objects. Override `isSame` for anything else.
 */
export class WatchedList<T> {
  private initial: T[] = [];
  private current: T[] = [];

  constructor(initial: Iterable<T> = []) {
    this.replace(initial);
    this.commit();
  }

  /** The items now in the list, in the order they were added. */
  get items(): readonly T[] {
    return [...this.current];
  }

  /** Items in the list now that were not there at the last commit. */
  get added(): readonly T[] {
    return this.current.filter((item) => !this.includes(this.initial, item));
  }

  /** Items that were there at the last commit and are gone now. */
  get removed(): readonly T[] {
    return this.initial.filter((item) => !this.includes(this.current, item));
  }

  get size(): number {
    return this.current.length;
  }

  get hasChanges(): boolean {
    return this.added.length > 0 || this.removed.length > 0;
  }

  has(item: T): boolean {
    return this.includes(this.current, item);
  }

  /** Adds the item unless one that is the same is already in the list. */
  add(item: T): void {
    if (!this.has(item)) this.current.push(item);
  }

  remove(item: T): void {
    this.current = this.current.filter((other) => !this.isSame(other, item));
  }

  /**
   * Makes the list hold exactly these items. Items that are already in the
   * list stay as they are, so only the real difference shows up in `added`
   * and `removed`.
   */
  replace(items: Iterable<T>): void {
    const wanted = [...items];
    this.current = this.current.filter((item) => this.includes(wanted, item));
    for (const item of wanted) this.add(item);
  }

  /**
   * Accepts the current items as the new baseline. Call it once the changes
   * have been saved; `added` and `removed` are empty afterwards.
   */
  commit(): void {
    this.initial = [...this.current];
  }

  /** Decides whether two items are the same item. */
  protected isSame(a: T, b: T): boolean {
    return a === b || (hasEquals(a) && a.equals(b));
  }

  private includes(items: readonly T[], item: T): boolean {
    return items.some((other) => this.isSame(other, item));
  }
}

function hasEquals(
  value: unknown
): value is { equals(other: unknown): boolean } {
  return (
    typeof value === "object" &&
    value !== null &&
    "equals" in value &&
    typeof value.equals === "function"
  );
}
