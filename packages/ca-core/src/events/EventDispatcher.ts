import type { AggregateRoot } from "../domain/AggregateRoot";
import type { DomainEvent } from "../domain/DomainEvent";

export type EventHandler<E extends DomainEvent = DomainEvent> = (
  event: E
) => void | Promise<void>;

/**
 * A minimal in-process publisher for domain events. Handlers run one at a
 * time in the order they were registered, and a handler that throws stops
 * the dispatch and propagates the error.
 *
 * Use it when a queue or message bus would be more than you need. It is one
 * instance you create and pass around, not a global.
 */
export class EventDispatcher {
  private readonly handlers = new Map<string, Set<EventHandler>>();

  /** Registers a handler and returns a function that removes it. */
  public on<E extends DomainEvent>(
    name: E["name"],
    handler: EventHandler<E>
  ): () => void {
    let registered = this.handlers.get(name);
    if (!registered) {
      registered = new Set();
      this.handlers.set(name, registered);
    }
    registered.add(handler as EventHandler);

    return () => {
      registered.delete(handler as EventHandler);
    };
  }

  public async dispatch(event: DomainEvent): Promise<void> {
    for (const handler of [...(this.handlers.get(event.name) ?? [])]) {
      await handler(event);
    }
  }

  /**
   * Pulls every recorded event from the aggregate and dispatches them in
   * order. Call it after the aggregate has been saved.
   */
  public async dispatchFrom(
    aggregate: AggregateRoot<unknown, string>
  ): Promise<void> {
    for (const event of aggregate.pullDomainEvents()) {
      await this.dispatch(event);
    }
  }
}
