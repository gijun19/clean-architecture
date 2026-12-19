import { defineConfig, globalIgnores } from "eslint/config";
import config, { layers } from "@gijun19/eslint-config";

const core = "packages/ca-core/src";

export default defineConfig([
  globalIgnores(["**/dist/**", "**/coverage/**"]),
  config,
  {
    rules: {
      "no-console": "error",
    },
  },
  // ca-core obeys its own dependency rule. The optional entries are siblings:
  // each may use the core, none may use another. The Express glue sits
  // outside them all.
  layers([
    `${core}/domain`,
    `${core}/application`,
    [
      `${core}/events`,
      `${core}/errors`,
      `${core}/watched-list`,
      `${core}/adapters`,
    ],
    `${core}/express`,
  ]),
]);
