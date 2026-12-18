import { describe, expect, it } from "vitest";
import { AggregateRoot } from "./AggregateRoot";
import type { DomainEvent } from "./DomainEvent";
import { Entity } from "./Entity";
import { Id } from "./Id";

class OrderPlaced implements DomainEvent {
  readonly name = "order.placed";
  readonly occurredAt = new Date();
  readonly aggregateId: Id<"Order">;

  constructor(aggregateId: Id<"Order">) {
    this.aggregateId = aggregateId;
  }
}

class OrderCancelled implements DomainEvent {
  readonly name = "order.cancelled";
  readonly occurredAt = new Date();
  readonly aggregateId: Id<"Order">;

  constructor(aggregateId: Id<"Order">) {
    this.aggregateId = aggregateId;
  }
}

class Order extends AggregateRoot<{ status: string }, "Order"> {
  static place(): Order {
    const order = new Order({ status: "placed" });
    order.record(new OrderPlaced(order.id));
    return order;
  }

  cancel(): void {
    this.props.status = "cancelled";
    this.record(new OrderCancelled(this.id));
  }
}

describe("AggregateRoot", () => {
  it("is an entity", () => {
    const order = Order.place();
    expect(order).toBeInstanceOf(Entity);
    expect(order.equals(order)).toBe(true);
  });

  it("starts with no events", () => {
    expect(new Order({ status: "draft" }).domainEvents).toEqual([]);
  });

  it("records events in the order they happened", () => {
    const order = Order.place();
    order.cancel();

    expect(order.domainEvents.map((event) => event.name)).toEqual([
      "order.placed",
      "order.cancelled",
    ]);
    expect(order.domainEvents[0]?.aggregateId).toBe(order.id);
  });

  it("hands over its events once and then forgets them", () => {
    const order = Order.place();

    const pulled = order.pullDomainEvents();

    expect(pulled).toHaveLength(1);
    expect(order.domainEvents).toEqual([]);
    expect(order.pullDomainEvents()).toEqual([]);
  });

  it("keeps recording after a pull", () => {
    const order = Order.place();
    order.pullDomainEvents();
    order.cancel();

    expect(order.domainEvents.map((event) => event.name)).toEqual([
      "order.cancelled",
    ]);
  });
});
