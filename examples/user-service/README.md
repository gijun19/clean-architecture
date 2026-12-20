# user-service example

A small Express service built with [`@gijun19/ca-core`](../../packages/ca-core): register a user, fetch a user, assign roles. It is the guide from the `ca-core` README, split into the files and layers a real project would have.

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

curl -X PUT localhost:3000/users/<id>/roles \
  -H 'content-type: application/json' \
  -d '{"roles":["editor","admin"]}'               # 200, and an audit line in the server log
curl localhost:3000/users/unknown                 # 404
```

Sending the same email twice answers 409; an invalid email answers 400. There is no build step: Node runs the TypeScript sources directly.

## Layout

```
src/
  domain/         Email, Role, User and its events, UserRepository (a contract)
  application/    RegisterUser, GetUser, AssignRoles
  infra/          InMemoryUserRepository, UserMapper
  http/           one controller per use case, userBody
  app.ts          composition root: builds the object graph and the Express app
  main.ts         starts the server
  app.test.ts     drives the service over HTTP
```

| Layer         | Knows about             | Uses from the library                                                      |
| ------------- | ----------------------- | -------------------------------------------------------------------------- |
| `domain`      | nothing else            | `ValueObject`, `AggregateRoot`, `DomainEvent`, `Repository`, `WatchedList` |
| `application` | `domain`                | `UseCase`, `Result`, `/errors`, `/events`                                  |
| `infra`       | `domain`, `application` | `Mapper`                                                                   |
| `http`        | `domain`, `application` | `Controller`, `errorResponse`                                              |
| `app.ts`      | everything              | `EventDispatcher`, `toHandler`, `errorHandler`                             |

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

## Writing only what changed

A user's roles live in a `WatchedList`. `PUT /users/:id/roles` replaces the whole list, yet the repository writes only the difference: going from `viewer, editor` to `editor, admin` is one insert and one delete, and sending the same roles again writes nothing and records no event. See `User.assignRoles`, `InMemoryUserRepository.save` and its test.

## Things to try

- Replace `InMemoryUserRepository` with a database-backed class. Only `infra/` and one line of `app.ts` change.
- Add a `RenameUser` use case: a method on `User` that returns a `Result`, a use case, a controller, one route.
