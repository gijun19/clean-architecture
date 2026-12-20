# packages/eslint-config

The shareable ESLint flat config, `@gijun19/eslint-config`. Plain ESM JavaScript with a hand-written `index.d.ts`; there is no build step. Requires ESLint 10.

- `index.js` — the config (Node globals, `@eslint/js` recommended, `typescript-eslint` recommended for TS files, `eslint-config-prettier` last) and the re-export of `layers`.
- `layers.js` — `layers(order)`: flat-config entries that make an import from an inner layer folder to an outer or sibling one a lint error. Built on the core `no-restricted-imports` rule, so it adds no dependency. It matches the folder name in the import path, never a resolved file, and never matches a package import.
- `layers.test.js` — tests through ESLint's Node API (`lintText`). Both `.js` files are inside the 100% coverage gate.
- A file added here must also be listed in `files` in `package.json`, or it will not be published.
- The root `eslint.config.js` consumes this package through the workspace and applies `layers()` to `ca-core`. `examples/user-service/eslint.config.js` shows the adopter's use.
