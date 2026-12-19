# `@gijun19/eslint-config` 🚀

A simple, shareable ESLint flat configuration for NodeJS and TypeScript.

It bundles `@eslint/js` recommended rules, `typescript-eslint` recommended rules for TypeScript files, Node globals, and `eslint-config-prettier` so formatting is left to Prettier.

## Usage

Requires ESLint 10 or later.

```js
// eslint.config.js
import { defineConfig } from "eslint/config";
import config from "@gijun19/eslint-config";

export default defineConfig([config]);
```

## Enforcing the dependency rule

Clean Architecture has one rule that everything else follows from: dependencies point inwards. `layers()` turns it into a lint error.

List your layer folders from the innermost to the outermost. Code in a layer may import from its own folder and from any layer listed before it, and nothing listed after it. An array holds sibling layers of the same rank, which may not import each other.

```js
// eslint.config.js
import { defineConfig } from "eslint/config";
import config, { layers } from "@gijun19/eslint-config";

export default defineConfig([
  config,
  layers(["src/domain", "src/application", ["src/infra", "src/http"]]),
]);
```

With that in place, this fails:

```ts
// src/domain/User.ts
import { db } from "../infra/db";
// error: The "domain" layer must not depend on the "infra" layer. Dependencies point inwards.
```

Things to know:

- Files outside every listed folder (a composition root such as `src/main.ts`) are not restricted.
- Imports are matched by folder name in the import path: relative paths and the `@/`, `~/` and `#` alias styles. Layer folder names must be unique, and a subfolder inside one layer that shares a name with another layer will be reported.
- Imports of packages are never matched; `layers()` does not stop domain code from importing a framework.
- It is built on ESLint's `no-restricted-imports`. Flat config keeps only the last options for a rule, so your own `no-restricted-imports` options do not apply to files inside a layer.
