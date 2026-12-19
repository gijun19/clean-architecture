import { AggregateRoot, type DomainEvent, type Id } from "@gijun19/ca-core";
import type { Email } from "./Email.ts";

export type UserId = Id<"User">;

export class UserRegistered implements DomainEvent {
  readonly name = "user.registered";
  readonly occurredAt = new Date();
  readonly aggregateId: UserId;
  readonly email: string;

  constructor(user: User) {
    this.aggregateId = user.id;
    this.email = user.email.value;
  }
}

export interface UserProps {
  email: Email;
  name: string;
}

export class User extends AggregateRoot<UserProps, "User"> {
  private constructor(props: UserProps, id?: UserId) {
    super(props, id);
  }

  get email(): Email {
    return this.props.email;
  }

  get name(): string {
    return this.props.name;
  }

  /** A new user: gets a fresh id and records that it happened. */
  static register(props: UserProps): User {
    const user = new User(props);
    user.record(new UserRegistered(user));
    return user;
  }

  /** An existing user loaded from storage: no event. */
  static restore(props: UserProps, id: UserId): User {
    return new User(props, id);
  }
}
