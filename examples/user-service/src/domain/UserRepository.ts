import type { Repository } from "@gijun19/ca-core";
import type { Email } from "./Email.ts";
import type { User } from "./User.ts";

/** Defined by the domain, implemented by the infrastructure layer. */
export interface UserRepository extends Repository<User> {
  findByEmail(email: Email): Promise<User | null>;
}
