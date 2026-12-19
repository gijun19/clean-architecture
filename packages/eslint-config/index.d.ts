import type { Linter } from "eslint";

declare const config: Linter.Config[];
export default config;

/**
 * Build flat-config entries that enforce the dependency rule: code may import
 * from its own layer and from layers further in, never from a layer further out.
 *
 * `order` lists layer folders from the innermost to the outermost. An entry
 * that is an array holds sibling layers of the same rank; siblings may not
 * import each other.
 */
export function layers(
  order: ReadonlyArray<string | ReadonlyArray<string>>
): Linter.Config[];
