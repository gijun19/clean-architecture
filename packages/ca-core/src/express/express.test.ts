import type { AddressInfo } from "node:net";
import express, { type Express, type Request, type Response } from "express";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Controller } from "../adapters/index";
import { AppError } from "../application/AppError";
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
  UnexpectedError,
  ValidationError,
} from "../errors/index";
import {
  defaultStatusRules,
  errorHandler,
  errorResponse,
  statusFor,
  toHandler,
  type HttpResponse,
  type StatusRule,
} from "./index";

class PaymentRequired extends AppError {}

const customRules: readonly StatusRule[] = [
  [PaymentRequired, 402],
  ...defaultStatusRules,
];

describe("statusFor", () => {
  it.each([
    [new ValidationError("x"), 400],
    [new UnauthorizedError("x"), 401],
    [new ForbiddenError("x"), 403],
    [new NotFoundError("x"), 404],
    [new ConflictError("x"), 409],
    [new UnexpectedError("x"), 500],
    [new Error("x"), 500],
    ["not an error", 500],
  ])("maps %o to %i", (error, status) => {
    expect(statusFor(error)).toBe(status);
  });

  it("maps subclasses of a known error", () => {
    class EmailTaken extends ConflictError {}

    expect(statusFor(new EmailTaken("x"))).toBe(409);
  });

  it("takes extra rules, first match first", () => {
    expect(statusFor(new PaymentRequired("x"))).toBe(500);
    expect(statusFor(new PaymentRequired("x"), customRules)).toBe(402);
    expect(statusFor(new NotFoundError("x"), customRules)).toBe(404);
    expect(
      statusFor(new NotFoundError("x"), [[AppError, 418], ...customRules])
    ).toBe(418);
  });
});

describe("errorResponse", () => {
  it("carries the message of an expected failure", () => {
    expect(errorResponse(new NotFoundError("no such user"))).toEqual({
      status: 404,
      body: { error: "no such user" },
    });
    expect(errorResponse(new PaymentRequired("pay up"), customRules)).toEqual({
      status: 402,
      body: { error: "pay up" },
    });
  });

  it("hides the message of anything that maps to a 500", () => {
    const hidden = { status: 500, body: { error: "Internal Server Error" } };

    expect(
      errorResponse(new UnexpectedError("db password is hunter2"))
    ).toEqual(hidden);
    expect(errorResponse(new Error("boom"))).toEqual(hidden);
    expect(errorResponse("boom")).toEqual(hidden);
  });

  it("hides a non-error that a rule maps below 500", () => {
    class Odd {}
    const rules = [
      [Odd as unknown as StatusRule[0], 400],
    ] satisfies StatusRule[];

    expect(errorResponse(new Odd(), rules)).toEqual({
      status: 400,
      body: { error: "Internal Server Error" },
    });
  });
});

describe("with an Express app", () => {
  let close: (() => Promise<void>) | undefined;

  afterEach(async () => {
    await close?.();
    close = undefined;
  });

  async function serve(app: Express): Promise<string> {
    const server = app.listen(0);
    await new Promise((resolve) => server.once("listening", resolve));
    close = () =>
      new Promise((resolve, reject) =>
        server.close((error) => (error ? reject(error) : resolve()))
      );
    return `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  }

  const post = (url: string, body: unknown) =>
    fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });

  const controller = <Input>(
    handle: Controller<Input, HttpResponse>["handle"]
  ): Controller<Input, HttpResponse> => ({ handle });

  it("passes the parsed body to the controller and sends its response", async () => {
    const app = express().use(express.json());
    app.post(
      "/users",
      toHandler(
        controller((input: { name: string }) => ({
          status: 201,
          body: { greeting: `hello ${input.name}` },
          headers: { location: "/users/1" },
        }))
      )
    );
    const url = await serve(app);

    const response = await post(`${url}/users`, { name: "Ada" });

    expect(response.status).toBe(201);
    expect(response.headers.get("location")).toBe("/users/1");
    expect(response.headers.get("content-type")).toContain("application/json");
    expect(await response.json()).toEqual({ greeting: "hello Ada" });
  });

  it("builds the input with toInput and awaits async controllers", async () => {
    const app = express();
    app.get(
      "/users/:id",
      toHandler(
        controller(async (input: { id: string; verbose: boolean }) => ({
          status: 200,
          body: input,
        })),
        (req) => ({
          id: String(req.params.id),
          verbose: req.query.verbose === "1",
        })
      )
    );
    const url = await serve(app);

    const response = await fetch(`${url}/users/42?verbose=1`);

    expect(await response.json()).toEqual({ id: "42", verbose: true });
  });

  it("sends an empty response when there is no body", async () => {
    const app = express();
    app.delete("/users/1", toHandler(controller(() => ({ status: 204 }))));
    const url = await serve(app);

    const response = await fetch(`${url}/users/1`, { method: "DELETE" });

    expect(response.status).toBe(204);
    expect(await response.text()).toBe("");
  });

  it("sends falsy bodies as JSON", async () => {
    const app = express();
    app.get(
      "/null",
      toHandler(controller(() => ({ status: 200, body: null })))
    );
    app.get("/zero", toHandler(controller(() => ({ status: 200, body: 0 }))));
    const url = await serve(app);

    expect(await (await fetch(`${url}/null`)).json()).toBeNull();
    expect(await (await fetch(`${url}/zero`)).json()).toBe(0);
  });

  it("turns thrown and rejected AppErrors into JSON through errorHandler", async () => {
    const app = express();
    app.get(
      "/thrown",
      toHandler(
        controller(() => {
          throw new NotFoundError("no such user");
        })
      )
    );
    app.get(
      "/rejected",
      toHandler(
        controller(async () => {
          throw new PaymentRequired("pay up");
        })
      )
    );
    app.get(
      "/bad-input",
      toHandler(
        controller(() => ({ status: 200 })),
        () => {
          throw new ValidationError("id must be a number");
        }
      )
    );
    app.get("/plain", () => {
      throw new ForbiddenError("not yours");
    });
    app.use(errorHandler(customRules));
    const url = await serve(app);

    const results = [];
    for (const path of ["/thrown", "/rejected", "/bad-input", "/plain"]) {
      const response = await fetch(url + path);
      results.push([response.status, await response.json()]);
    }

    expect(results).toEqual([
      [404, { error: "no such user" }],
      [402, { error: "pay up" }],
      [400, { error: "id must be a number" }],
      [403, { error: "not yours" }],
    ]);
  });

  it("uses the default rules and hides unexpected errors", async () => {
    const app = express();
    app.get("/conflict", () => {
      throw new ConflictError("taken");
    });
    app.get("/unexpected", () => {
      throw new UnexpectedError("db password is hunter2");
    });
    app.use(errorHandler());
    const url = await serve(app);

    const conflict = await fetch(`${url}/conflict`);
    const unexpected = await fetch(`${url}/unexpected`);

    expect([conflict.status, await conflict.json()]).toEqual([
      409,
      { error: "taken" },
    ]);
    expect([unexpected.status, await unexpected.json()]).toEqual([
      500,
      { error: "Internal Server Error" },
    ]);
  });

  it("leaves errors that are not AppErrors to the next handler", async () => {
    const seen: unknown[] = [];
    const bug = new TypeError("undefined is not a function");
    const app = express();
    app.get(
      "/bug",
      toHandler(
        controller(() => {
          throw bug;
        })
      )
    );
    app.use(errorHandler());
    app.use(
      (error: unknown, _req: Request, res: Response, next: () => void) => {
        void next;
        seen.push(error);
        res.status(500).send("handled elsewhere");
      }
    );
    const url = await serve(app);

    const response = await fetch(`${url}/bug`);

    expect(response.status).toBe(500);
    expect(await response.text()).toBe("handled elsewhere");
    expect(seen).toEqual([bug]);
  });
});

describe("errorHandler", () => {
  it("does not write a second response once headers are sent", () => {
    const error = new NotFoundError("too late");
    const next = vi.fn();
    const res = { headersSent: true } as Response;

    errorHandler()(error, {} as Request, res, next);

    expect(next).toHaveBeenCalledExactlyOnceWith(error);
  });
});
