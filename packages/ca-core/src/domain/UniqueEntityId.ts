export class UniqueEntityId {
  public readonly value: string;

  /**
   * Wraps an existing id, or generates a random UUID when none is given.
   */
  constructor(value?: string) {
    if (value === "") {
      throw new Error("A UniqueEntityId cannot be an empty string.");
    }
    this.value = value !== undefined ? value : crypto.randomUUID();
  }

  equals(uuid: UniqueEntityId): boolean {
    return uuid.value === this.value;
  }
}
