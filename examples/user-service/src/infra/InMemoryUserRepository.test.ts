import { describe, expect, it } from "vitest";
import { Email } from "../domain/Email.ts";
import { Role, type RoleName } from "../domain/Role.ts";
import { User } from "../domain/User.ts";
import { InMemoryUserRepository } from "./InMemoryUserRepository.ts";

const roles = (...names: RoleName[]) =>
  names.map((name) => Role.create(name).unwrap());

describe("InMemoryUserRepository", () => {
  it("writes only the roles that changed", async () => {
    const users = new InMemoryUserRepository();
    const user = User.register({
      email: Email.create("ada@example.com").unwrap(),
      name: "Ada",
    });

    user.assignRoles(roles("viewer", "editor"));
    await users.save(user);
    await users.save(user);

    expect(users.roleWrites).toEqual(["insert viewer", "insert editor"]);

    const loaded = await users.findById(user.id);
    loaded?.assignRoles(roles("editor", "admin"));
    await users.save(loaded as User);

    expect(users.roleWrites.slice(2)).toEqual([
      "insert admin",
      "delete viewer",
    ]);
    expect((await users.findById(user.id))?.roles).toEqual(
      roles("editor", "admin")
    );
  });

  it("forgets a deleted user and its roles", async () => {
    const users = new InMemoryUserRepository();
    const user = User.register({
      email: Email.create("ada@example.com").unwrap(),
      name: "Ada",
    });
    user.assignRoles(roles("admin"));
    await users.save(user);

    await users.delete(user.id);

    expect(await users.findById(user.id)).toBeNull();
    expect(await users.findByEmail(user.email)).toBeNull();
  });
});
