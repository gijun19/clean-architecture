import type { DomainEvent } from "./DomainEvent";
import { Entity } from "./Entity";

/**
 * The entry point to a cluster of objects that change together. Outside code
 * holds a reference only to the root, and a repository loads and saves the
 * aggregate as a whole.
 *
 * An aggregate records what happened to it as domain events. Recording does
 * not deliver anything: whoever saves the aggregate takes the events with
 * `pullDomainEvents()` and publishes them however the application chooses.
 */
export abstract class AggregateRoot<
  Props,
  Brand extends string = string,
> extends Entity<Props, Brand> {
  private recorded: DomainEvent[] = [];

  /** The events recorded since the last pull, oldest first. */
  public get domainEvents(): readonly DomainEvent[] {
    return this.recorded;
  }

  protected record(event: DomainEvent): void {
    this.recorded.push(event);
  }

  /** Returns the recorded events and clears them from the aggregate. */
  public pullDomainEvents(): DomainEvent[] {
    const events = this.recorded;
    this.recorded = [];
    return events;
  }
}
