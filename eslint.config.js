import { defineConfig, globalIgnores } from "eslint/config";
import config from "@gijun19/eslint-config";

export default defineConfig([
  globalIgnores(["**/dist/**", "**/coverage/**"]),
  config,
  {
    rules: {
      "no-console": "error",
    },
  },
]);
