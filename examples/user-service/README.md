# user-service example

A small Express service built with [`@gijun19/ca-core`](../../packages/ca-core): register a user, fetch a user. It is the guide from the `ca-core` README, split into the files and layers a real project would have.

## Run it

From the repository root:

```sh
pnpm install
pnpm build                                   # the example uses the built library
pnpm --filter user-service-example start     # http://localhost:3000
```

```sh
curl -i -X POST localhost:3000/users \
  -H 'content-type: application/json' \
  -d '{"email":"ada@example.com","name":"Ada"}'   # 201, Location: /users/<id>

curl localhost:3000/users/<id>                    # 200
curl localhost:3000/users/unknown                 # 404
```

Sending the same email twice answers 409; an invalid email answers 400. There is no build step: Node runs the TypeScript sources directly.

## Layout

```
src/
  domain/         Email, User, UserRegistered, UserRepository (a contract)
  application/    RegisterUser, GetUser
  infra/          InMemoryUserRepository, UserMapper
  http/           RegisterUserController, GetUserController
  app.ts          composition root: builds the object graph and the Express app
  main.ts         starts the server
  app.test.ts     drives the service over HTTP
```

| Layer         | Knows about             | Uses from the library                                       |
| ------------- | ----------------------- | ----------------------------------------------------------- |
| `domain`      | nothing else            | `ValueObject`, `AggregateRoot`, `DomainEvent`, `Repository` |
| `application` | `domain`                | `UseCase`, `Result`, `/errors`, `/events`                   |
| `infra`       | `domain`, `application` | `Mapper`                                                    |
| `http`        | `domain`, `application` | `Controller`, `errorResponse`                               |
| `app.ts`      | everything              | `EventDispatcher`, `toHandler`, `errorHandler`              |

Express is imported in exactly one file, `app.ts`. The controllers return plain objects and never see a request.

## The dependency rule is enforced

[`eslint.config.js`](./eslint.config.js) needs one call:

```js
layers(["src/domain", "src/application", ["src/infra", "src/http"]]);
```

Add `import { InMemoryUserRepository } from "../infra/InMemoryUserRepository.ts"` to a file in `src/domain` and `pnpm lint` fails:

```
The "domain" layer must not depend on the "infra" layer. Dependencies point inwards
```

## Things to try

- Replace `InMemoryUserRepository` with a database-backed class. Only `infra/` and one line of `app.ts` change.
- Add a `RenameUser` use case: a method on `User` that returns a `Result`, a use case, a controller, one route.
