import { AggregateRoot, type DomainEvent, type Id } from "@gijun19/ca-core";
import { WatchedList } from "@gijun19/ca-core/watched-list";
import type { Email } from "./Email.ts";
import type { Role, RoleName } from "./Role.ts";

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

export class UserRolesChanged implements DomainEvent {
  readonly name = "user.roles-changed";
  readonly occurredAt = new Date();
  readonly aggregateId: UserId;
  readonly granted: RoleName[];
  readonly revoked: RoleName[];

  constructor(user: User, granted: readonly Role[], revoked: readonly Role[]) {
    this.aggregateId = user.id;
    this.granted = granted.map((role) => role.name);
    this.revoked = revoked.map((role) => role.name);
  }
}

export interface UserProps {
  email: Email;
  name: string;
  roles: WatchedList<Role>;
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

  get roles(): readonly Role[] {
    return this.props.roles.items;
  }

  /**
   * What a repository still has to write for the roles: the difference since
   * the user was loaded or last saved, not the whole list.
   */
  get unsavedRoles(): { granted: readonly Role[]; revoked: readonly Role[] } {
    return {
      granted: this.props.roles.added,
      revoked: this.props.roles.removed,
    };
  }

  /** A new user: gets a fresh id and records that it happened. */
  static register(props: Pick<UserProps, "email" | "name">): User {
    const user = new User({ ...props, roles: new WatchedList() });
    user.record(new UserRegistered(user));
    return user;
  }

  /** An existing user loaded from storage: no event. */
  static restore(
    props: Pick<UserProps, "email" | "name"> & { roles: Role[] },
    id: UserId
  ): User {
    return new User({ ...props, roles: new WatchedList(props.roles) }, id);
  }

  /** Makes the user hold exactly these roles. Records an event if any changed. */
  assignRoles(roles: readonly Role[]): void {
    const before = new WatchedList(this.props.roles.items);
    before.replace(roles);
    if (!before.hasChanges) return;

    this.props.roles.replace(roles);
    this.record(new UserRolesChanged(this, before.added, before.removed));
  }

  /** Called by the repository once the role changes have been written. */
  rolesSaved(): void {
    this.props.roles.commit();
  }
}
