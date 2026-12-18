# `@gimli01/eslint-config` 🚀

A simple, shareable ESLint flat configuration for NodeJS and TypeScript.

It bundles `@eslint/js` recommended rules, `typescript-eslint` recommended rules for TypeScript files, Node globals, and `eslint-config-prettier` so formatting is left to Prettier.

## Usage

Requires ESLint 9 or later (flat config).

```js
// eslint.config.js
import { defineConfig } from "eslint/config";
import config from "@gimli01/eslint-config";

export default defineConfig([config]);
```
