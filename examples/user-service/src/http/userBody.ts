import type { User } from "../domain/User.ts";

/** How a user looks in a response body. */
export function userBody(user: User) {
  return {
    id: user.id.value,
    email: user.email.value,
    name: user.name,
    roles: user.roles.map((role) => role.name),
  };
}
