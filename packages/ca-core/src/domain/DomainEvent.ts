import type { Id } from "./Id";

/**
 * Something that happened in the domain, named in the past tense
 * (`"user.registered"`). Events are plain immutable data.
 */
export interface DomainEvent {
  /** A stable name handlers subscribe to. */
  readonly name: string;
  readonly occurredAt: Date;
  /** The aggregate the event happened to. */
  readonly aggregateId: Id;
}
