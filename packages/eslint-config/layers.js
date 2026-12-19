/**
 * Build flat-config entries that enforce the dependency rule: code may import
 * from its own layer and from layers further in, never from a layer further out.
 *
 * `order` lists layer folders from the innermost to the outermost. An entry
 * that is an array holds sibling layers of the same rank; siblings may not
 * import each other.
 *
 *   layers(["src/domain", "src/application", ["src/infra", "src/http"]])
 *
 * Imports are matched by folder name in the import path ("../application/x",
 * "@/application/x"), not by resolving the file, so layer folder names must be
 * unique. Bare package imports are never matched.
 *
 * Built on ESLint's `no-restricted-imports`. In flat config a later entry for
 * the same rule replaces an earlier one, so put your own
 * `no-restricted-imports` options for these files before `layers()` and expect
 * them to be replaced, or scope them to other files.
 *
 * @param {ReadonlyArray<string | ReadonlyArray<string>>} order
 * @returns {import("eslint").Linter.Config[]}
 */
export function layers(order) {
  const ranks = order.map((entry) =>
    (typeof entry === "string" ? [entry] : entry).map(toLayer)
  );

  const all = ranks.flat();
  const names = new Set();
  for (const layer of all) {
    if (names.has(layer.name)) {
      throw new Error(
        `layers(): two layers are named "${layer.name}". Layer folder names must be unique.`
      );
    }
    names.add(layer.name);
  }

  return ranks.flatMap((rank, index) =>
    rank.flatMap((layer) => {
      const allowed = new Set([layer, ...ranks.slice(0, index).flat()]);
      const forbidden = all.filter((other) => !allowed.has(other));
      if (forbidden.length === 0) return [];

      return {
        name: `layers/${layer.name}`,
        files: [`${layer.folder}/**`],
        rules: {
          "no-restricted-imports": [
            "error",
            {
              patterns: forbidden.map((other) => ({
                regex: importPattern(other.name),
                message: `The "${layer.name}" layer must not depend on the "${other.name}" layer. Dependencies point inwards.`,
              })),
            },
          ],
        },
      };
    })
  );
}

function toLayer(folder) {
  const trimmed = folder.replace(/^\.\//, "").replace(/\/+$/, "");
  const name = trimmed.split("/").at(-1);
  if (!name) {
    throw new Error(`layers(): "${folder}" is not a folder path.`);
  }
  return { folder: trimmed, name };
}

// A relative path ("./", "../") or an alias ("@/", "~/", "#") that has the
// layer's folder name as a whole path segment.
function importPattern(name) {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return `^(\\.|[@~]/|#)(.*/)?${escaped}(/|$)`;
}
