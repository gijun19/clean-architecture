import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "./app.ts";

describe("user-service over HTTP", () => {
  let server: Server;
  let url: string;
  let welcomed: string[];
  let audited: string[];

  beforeEach(async () => {
    welcomed = [];
    audited = [];
    const app = createApp({
      sendWelcomeEmail: (email) => {
        welcomed.push(email);
      },
      audit: (entry) => {
        audited.push(entry);
      },
    });
    server = app.listen(0);
    await new Promise((resolve) => server.once("listening", resolve));
    url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });

  afterEach(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  const register = (body: unknown) =>
    fetch(`${url}/users`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });

  it("registers a user, then serves it back", async () => {
    const created = await register({ email: " Ada@Example.com", name: "Ada" });
    const { id } = (await created.json()) as { id: string };

    expect(created.status).toBe(201);
    expect(created.headers.get("location")).toBe(`/users/${id}`);
    expect(welcomed).toEqual(["ada@example.com"]);

    const fetched = await fetch(`${url}/users/${id}`);

    expect(fetched.status).toBe(200);
    expect(await fetched.json()).toEqual({
      id,
      email: "ada@example.com",
      name: "Ada",
      roles: [],
    });
  });

  describe("roles", () => {
    const assign = (id: string, body: unknown) =>
      fetch(`${url}/users/${id}/roles`, {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });

    const registered = async () => {
      const created = await register({ email: "ada@example.com", name: "Ada" });
      return ((await created.json()) as { id: string }).id;
    };

    it("replaces a user's roles and audits only what changed", async () => {
      const id = await registered();

      const first = await assign(id, { roles: ["viewer", "editor"] });
      const second = await assign(id, { roles: ["editor", "admin"] });
      const unchanged = await assign(id, { roles: ["admin", "editor"] });

      expect(first.status).toBe(200);
      expect(await second.json()).toMatchObject({ roles: ["editor", "admin"] });
      expect(unchanged.status).toBe(200);
      expect(audited).toEqual([
        `user ${id} granted [viewer,editor] revoked []`,
        `user ${id} granted [admin] revoked [viewer]`,
      ]);

      const fetched = await fetch(`${url}/users/${id}`);

      expect(await fetched.json()).toMatchObject({
        roles: ["editor", "admin"],
      });
    });

    it.each([
      [{ roles: ["root"] }, "role must be one of: admin, editor, viewer"],
      [{ roles: "admin" }, "roles must be a list"],
      [{}, "roles must be a list"],
    ])("answers 400 for the body %j", async (body, error) => {
      const id = await registered();

      const response = await assign(id, body);

      expect(response.status).toBe(400);
      expect(await response.json()).toEqual({ error });
      expect(audited).toEqual([]);
    });

    it("answers 404 for an unknown user", async () => {
      const response = await assign("does-not-exist", { roles: ["admin"] });

      expect(response.status).toBe(404);
    });
  });

  it("answers 409 for a duplicate email and sends no second welcome", async () => {
    await register({ email: "ada@example.com", name: "Ada" });

    const duplicate = await register({ email: "ADA@example.com", name: "B" });

    expect(duplicate.status).toBe(409);
    expect(await duplicate.json()).toEqual({
      error: "ada@example.com is already registered",
    });
    expect(welcomed).toHaveLength(1);
  });

  it("answers 400 for an invalid email", async () => {
    const invalid = await register({ email: "nope", name: "Ada" });

    expect(invalid.status).toBe(400);
    expect(await invalid.json()).toEqual({
      error: '"nope" is not a valid email address',
    });
  });

  it("answers 404 for an unknown user", async () => {
    const missing = await fetch(`${url}/users/does-not-exist`);

    expect(missing.status).toBe(404);
    expect(await missing.json()).toEqual({
      error: "No user with id does-not-exist",
    });
  });
});
