import { Entity, UniqueEntityId, ValueObj, WatchedList } from "./domain";
import { BaseMapper } from "./infra/BaseMapper";
import { BaseRepo } from "./infra/BaseRepo";
import { BaseController } from "./interfaces/BaseController";
import * as AppErrors from "./logic/AppError";

/**
 * Every building block is a named export, usable as both a value and a type.
 */
export type { UseCase } from "./@types/UseCase";
export { Entity, UniqueEntityId, ValueObj, WatchedList };
export { BaseMapper, BaseRepo };
export { BaseController };
export { AppErrors };
export { Result, Left, Right, left, right } from "./logic/Result";
export type { Either, ResultProps } from "./logic/Result";
export { UseCaseError } from "./logic/UseCaseError";
export { shallowEqualArrays, shallowEqualObjects } from "./util/shallowEqual";

/**
 * The same classes grouped by architectural layer, for callers who prefer
 * `Domain.Entity` to a flat import. These are plain objects, so they work in
 * value positions (`extends Domain.Entity<Props>`) but not as type names.
 */
export const Domain = {
  Entity,
  UniqueEntityId,
  ValueObj,
  WatchedList,
};

export const Infra = {
  BaseRepo,
  BaseMapper,
};

export const Interfaces = {
  BaseController,
};
