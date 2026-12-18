export class UniqueEntityId {
  public readonly value: string;
  constructor(value?: string) {
    this.value = value ? value : crypto.randomUUID();
  }

  equals(uuid: UniqueEntityId): boolean {
    return uuid.value === this.value;
  }
}
