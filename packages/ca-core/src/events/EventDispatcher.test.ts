import { describe, expect, it, vi } from "vitest";
import { AggregateRoot } from "../domain/AggregateRoot";
import type { DomainEvent } from "../domain/DomainEvent";
import { Id } from "../domain/Id";
import { EventDispatcher } from "./index";

class OrderPlaced implements DomainEvent {
  readonly name = "order.placed";
  readonly occurredAt = new Date();
  readonly aggregateId: Id<"Order">;
  readonly total: number;

  constructor(aggregateId: Id<"Order">, total: number) {
    this.aggregateId = aggregateId;
    this.total = total;
  }
}

class OrderShipped implements DomainEvent {
  readonly name = "order.shipped";
  readonly occurredAt = new Date();
  readonly aggregateId: Id<"Order">;

  constructor(aggregateId: Id<"Order">) {
    this.aggregateId = aggregateId;
  }
}

class Order extends AggregateRoot<{ total: number }, "Order"> {
  static place(total: number): Order {
    const order = new Order({ total });
    order.record(new OrderPlaced(order.id, total));
    return order;
  }

  ship(): void {
    this.record(new OrderShipped(this.id));
  }
}

describe("EventDispatcher", () => {
  it("delivers an event to the handlers registered for its name", async () => {
    const dispatcher = new EventDispatcher();
    const onPlaced = vi.fn();
    const onShipped = vi.fn();
    dispatcher.on<OrderPlaced>("order.placed", onPlaced);
    dispatcher.on<OrderShipped>("order.shipped", onShipped);
    const event = new OrderPlaced(new Id(), 30);

    await dispatcher.dispatch(event);

    expect(onPlaced).toHaveBeenCalledExactlyOnceWith(event);
    expect(onShipped).not.toHaveBeenCalled();
  });

  it("does nothing for an event nobody listens to", async () => {
    await expect(
      new EventDispatcher().dispatch(new OrderShipped(new Id()))
    ).resolves.toBeUndefined();
  });

  it("runs handlers one at a time in registration order", async () => {
    const dispatcher = new EventDispatcher();
    const calls: string[] = [];
    dispatcher.on<OrderPlaced>("order.placed", async () => {
      await new Promise((resolve) => setTimeout(resolve, 5));
      calls.push("slow first");
    });
    dispatcher.on<OrderPlaced>("order.placed", () => {
      calls.push("fast second");
    });

    await dispatcher.dispatch(new OrderPlaced(new Id(), 1));

    expect(calls).toEqual(["slow first", "fast second"]);
  });

  it("gives the handler the concrete event type", async () => {
    const dispatcher = new EventDispatcher();
    let total = 0;
    dispatcher.on<OrderPlaced>("order.placed", (event) => {
      total = event.total;
    });

    await dispatcher.dispatch(new OrderPlaced(new Id(), 42));

    expect(total).toBe(42);
  });

  it("stops and propagates when a handler throws", async () => {
    const dispatcher = new EventDispatcher();
    const after = vi.fn();
    dispatcher.on<OrderPlaced>("order.placed", () => {
      throw new Error("handler failed");
    });
    dispatcher.on<OrderPlaced>("order.placed", after);

    await expect(
      dispatcher.dispatch(new OrderPlaced(new Id(), 1))
    ).rejects.toThrow("handler failed");
    expect(after).not.toHaveBeenCalled();
  });

  it("stops delivering to a handler once it is removed", async () => {
    const dispatcher = new EventDispatcher();
    const removed = vi.fn();
    const kept = vi.fn();
    const off = dispatcher.on<OrderPlaced>("order.placed", removed);
    dispatcher.on<OrderPlaced>("order.placed", kept);

    off();
    off();
    await dispatcher.dispatch(new OrderPlaced(new Id(), 1));

    expect(removed).not.toHaveBeenCalled();
    expect(kept).toHaveBeenCalledOnce();
  });

  it("lets a handler remove itself while an event is being delivered", async () => {
    const dispatcher = new EventDispatcher();
    const once = vi.fn(() => off());
    const always = vi.fn();
    const off = dispatcher.on<OrderPlaced>("order.placed", once);
    dispatcher.on<OrderPlaced>("order.placed", always);

    await dispatcher.dispatch(new OrderPlaced(new Id(), 1));
    await dispatcher.dispatch(new OrderPlaced(new Id(), 2));

    expect(once).toHaveBeenCalledOnce();
    expect(always).toHaveBeenCalledTimes(2);
  });

  describe("dispatchFrom", () => {
    it("publishes an aggregate's events in order and clears them", async () => {
      const dispatcher = new EventDispatcher();
      const seen: string[] = [];
      dispatcher.on<OrderPlaced>("order.placed", (e) => void seen.push(e.name));
      dispatcher.on<OrderShipped>(
        "order.shipped",
        (e) => void seen.push(e.name)
      );
      const order = Order.place(10);
      order.ship();

      await dispatcher.dispatchFrom(order);

      expect(seen).toEqual(["order.placed", "order.shipped"]);
      expect(order.domainEvents).toEqual([]);
    });

    it("does not publish the same events twice", async () => {
      const dispatcher = new EventDispatcher();
      const handler = vi.fn();
      dispatcher.on<OrderPlaced>("order.placed", handler);
      const order = Order.place(10);

      await dispatcher.dispatchFrom(order);
      await dispatcher.dispatchFrom(order);

      expect(handler).toHaveBeenCalledOnce();
    });
  });
});
