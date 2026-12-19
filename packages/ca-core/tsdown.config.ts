import { defineConfig } from "tsdown";

export default defineConfig({
  entry: {
    index: "src/index.ts",
    events: "src/events/index.ts",
    errors: "src/errors/index.ts",
    "watched-list": "src/watched-list/index.ts",
    adapters: "src/adapters/index.ts",
    express: "src/express/index.ts",
  },
  format: ["esm"],
  dts: true,
  sourcemap: true,
  clean: true,
});
