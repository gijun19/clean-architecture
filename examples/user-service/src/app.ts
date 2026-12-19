/**
 * The composition root: the one place that knows every layer. It builds the
 * object graph by hand; there is no container.
 */
import { EventDispatcher } from "@gijun19/ca-core/events";
import { errorHandler, toHandler } from "@gijun19/ca-core/express";
import express, { type Express } from "express";
import { GetUser } from "./application/GetUser.ts";
import { RegisterUser } from "./application/RegisterUser.ts";
import type { UserRegistered } from "./domain/User.ts";
import { GetUserController } from "./http/GetUserController.ts";
import { RegisterUserController } from "./http/RegisterUserController.ts";
import { InMemoryUserRepository } from "./infra/InMemoryUserRepository.ts";

export interface AppOptions {
  /** Called once for every newly registered user. */
  sendWelcomeEmail: (email: string) => void | Promise<void>;
}

export function createApp(options: AppOptions): Express {
  const users = new InMemoryUserRepository();

  const events = new EventDispatcher();
  events.on<UserRegistered>("user.registered", (event) =>
    options.sendWelcomeEmail(event.email)
  );

  const registerUser = new RegisterUserController(
    new RegisterUser(users, events)
  );
  const getUser = new GetUserController(new GetUser(users));

  const app = express();
  app.use(express.json());
  app.post("/users", toHandler(registerUser));
  app.get(
    "/users/:id",
    toHandler(getUser, (req) => ({ id: String(req.params.id) }))
  );
  app.use(errorHandler());
  return app;
}
