/**
 * The bare bones: everything needed to model an aggregate and a use case.
 * Optional pieces live in subpath imports (`/events`, `/errors`,
 * `/watched-list`, `/adapters`).
 */
export { Id } from "./domain/Id";
export { Entity } from "./domain/Entity";
export { ValueObject } from "./domain/ValueObject";
export { AggregateRoot } from "./domain/AggregateRoot";
export type { DomainEvent } from "./domain/DomainEvent";
export type { Repository } from "./domain/Repository";

export { Result, Ok, Fail } from "./application/Result";
export { Guard } from "./application/Guard";
export type { UseCase } from "./application/UseCase";
export { AppError } from "./application/AppError";
