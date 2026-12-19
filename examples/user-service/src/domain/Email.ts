import { Guard, Result, ValueObject } from "@gijun19/ca-core";

export class Email extends ValueObject<{ value: string }> {
  private constructor(value: string) {
    super({ value });
  }

  get value(): string {
    return this.props.value;
  }

  static create(raw: string): Result<Email> {
    return Guard.notEmpty(raw, "email")
      .map((value) => value.trim().toLowerCase())
      .andThen((value) =>
        value.includes("@")
          ? Result.ok(new Email(value))
          : Result.fail(`"${raw}" is not a valid email address`)
      );
  }
}
