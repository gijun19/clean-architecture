# examples/user-service

A private workspace package: a runnable Express app built on `@gijun19/ca-core`. It is the README guide split into the files a real project would have, plus role assignment to show `WatchedList`.

- Layers: `src/domain/`, `src/application/`, `src/infra/`, `src/http/`, enforced by this directory's own `eslint.config.js` (ESLint uses the config nearest to each file). `src/app.ts` is the composition root and the only file that imports Express; `src/main.ts` starts the server.
- It imports the built library, so `pnpm build` must have run before its typecheck or tests. `pnpm check` and CI build first.
- Relative imports end in `.ts` because Node runs the sources directly: `pnpm --filter user-service-example start`.
- Its tests run with the root `pnpm test` but are outside the coverage gate.
- Keep it in step with the README guide in `packages/ca-core` when the API changes, and keep its `README.md` in step with the routes.
