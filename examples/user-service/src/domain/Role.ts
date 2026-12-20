import { Guard, type Result, ValueObject } from "@gijun19/ca-core";

export const roleNames = ["admin", "editor", "viewer"] as const;
export type RoleName = (typeof roleNames)[number];

export class Role extends ValueObject<{ name: RoleName }> {
  private constructor(name: RoleName) {
    super({ name });
  }

  get name(): RoleName {
    return this.props.name;
  }

  static create(raw: unknown): Result<Role> {
    return Guard.oneOf(raw, roleNames, "role").map((name) => new Role(name));
  }
}
