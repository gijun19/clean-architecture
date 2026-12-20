/**
 * The composition root: the one place that knows every layer. It builds the
 * object graph by hand; there is no container.
 */
import { EventDispatcher } from "@gijun19/ca-core/events";
import { errorHandler, toHandler } from "@gijun19/ca-core/express";
import express, { type Express } from "express";
import { AssignRoles } from "./application/AssignRoles.ts";
import { GetUser } from "./application/GetUser.ts";
import { RegisterUser } from "./application/RegisterUser.ts";
import type { UserRegistered, UserRolesChanged } from "./domain/User.ts";
import { AssignRolesController } from "./http/AssignRolesController.ts";
import { GetUserController } from "./http/GetUserController.ts";
import { RegisterUserController } from "./http/RegisterUserController.ts";
import { InMemoryUserRepository } from "./infra/InMemoryUserRepository.ts";

export interface AppOptions {
  /** Called once for every newly registered user. */
  sendWelcomeEmail: (email: string) => void | Promise<void>;
  /** Called with one line for every change to a user's roles. */
  audit: (entry: string) => void | Promise<void>;
}

export function createApp(options: AppOptions): Express {
  const users = new InMemoryUserRepository();

  const events = new EventDispatcher();
  events.on<UserRegistered>("user.registered", (event) =>
    options.sendWelcomeEmail(event.email)
  );

  events.on<UserRolesChanged>("user.roles-changed", (event) =>
    options.audit(
      `user ${event.aggregateId} granted [${event.granted}] revoked [${event.revoked}]`
    )
  );

  const registerUser = new RegisterUserController(
    new RegisterUser(users, events)
  );
  const getUser = new GetUserController(new GetUser(users));
  const assignRoles = new AssignRolesController(new AssignRoles(users, events));

  const app = express();
  app.use(express.json());
  app.post("/users", toHandler(registerUser));
  app.get(
    "/users/:id",
    toHandler(getUser, (req) => ({ id: String(req.params.id) }))
  );
  app.put(
    "/users/:id/roles",
    toHandler(assignRoles, (req) => ({
      id: String(req.params.id),
      roles: req.body?.roles,
    }))
  );
  app.use(errorHandler());
  return app;
}
