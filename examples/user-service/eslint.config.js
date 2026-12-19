import { defineConfig } from "eslint/config";
import config, { layers } from "@gijun19/eslint-config";

export default defineConfig([
  config,
  // Innermost first. `infra` and `http` are siblings: neither may import the
  // other. `src/app.ts` and `src/main.ts` sit outside every layer, so they are
  // free to wire everything together.
  layers(["src/domain", "src/application", ["src/infra", "src/http"]]),
]);
