import { ESLint } from "eslint";
import { describe, expect, it } from "vitest";
import config, { layers } from "./index.js";

const order = ["src/domain", "src/application", ["src/infra", "src/http"]];

async function lint(filePath, code, configs = layers(order)) {
  const eslint = new ESLint({
    cwd: import.meta.dirname,
    overrideConfigFile: true,
    overrideConfig: configs,
  });
  const [result] = await eslint.lintText(code, { filePath });
  return result.messages.map((message) => ({
    rule: message.ruleId,
    message: message.message,
  }));
}

describe("layers", () => {
  it("lets a layer import from itself and from layers further in", async () => {
    expect(
      await lint("src/domain/User.js", 'import { Email } from "./Email";')
    ).toEqual([]);
    expect(
      await lint(
        "src/application/RegisterUser.js",
        'import { User } from "../domain/User";\nimport { hash } from "./hash";'
      )
    ).toEqual([]);
    expect(
      await lint(
        "src/http/routes.js",
        'import { RegisterUser } from "../application/RegisterUser";\nimport { User } from "../domain/User";'
      )
    ).toEqual([]);
  });

  it("rejects an import from a layer further out", async () => {
    const messages = await lint(
      "src/domain/User.js",
      'import { RegisterUser } from "../application/RegisterUser";'
    );

    expect(messages).toHaveLength(1);
    expect(messages[0].rule).toBe("no-restricted-imports");
    expect(messages[0].message).toContain(
      'The "domain" layer must not depend on the "application" layer.'
    );

    expect(
      await lint(
        "src/application/RegisterUser.js",
        'import { db } from "../infra/db";'
      )
    ).toHaveLength(1);
  });

  it("rejects imports between sibling layers", async () => {
    expect(
      await lint("src/http/routes.js", 'import { db } from "../infra/db";')
    ).toHaveLength(1);
    expect(
      await lint("src/infra/db.js", 'import { app } from "../http/app";')
    ).toHaveLength(1);
  });

  it("covers re-exports, deep paths, index imports and aliases", async () => {
    const file = "src/domain/nested/User.js";

    expect(await lint(file, 'export * from "../../infra/db";')).toHaveLength(1);
    expect(await lint(file, 'import "../../infra";')).toHaveLength(1);
    expect(await lint(file, 'import x from "@/infra/db";')).toHaveLength(1);
    expect(await lint(file, 'import x from "~/infra/db";')).toHaveLength(1);
    expect(await lint(file, 'import x from "#infra/db";')).toHaveLength(1);
  });

  it("ignores packages and folders that only resemble a layer name", async () => {
    const file = "src/domain/User.js";

    expect(await lint(file, 'import http from "http";')).toEqual([]);
    expect(await lint(file, 'import http from "node:http";')).toEqual([]);
    expect(await lint(file, 'import x from "infra";')).toEqual([]);
    expect(await lint(file, 'import x from "@scope/infra";')).toEqual([]);
    expect(await lint(file, 'import x from "./infrastructure";')).toEqual([]);
    expect(await lint(file, 'import x from "./my-infra/db";')).toEqual([]);
  });

  it("leaves files outside every layer alone", async () => {
    expect(
      await lint(
        "src/main.js",
        'import { db } from "./infra/db";\nimport { app } from "./http/app";'
      )
    ).toEqual([]);
  });

  it("checks type-only imports in TypeScript files", async () => {
    const messages = await lint(
      "src/domain/User.ts",
      'import type { Db } from "../infra/db";\nexport type X = Db;',
      [...config, ...layers(order)]
    );

    expect(messages.map((message) => message.rule)).toEqual([
      "no-restricted-imports",
    ]);
  });

  it("normalises folder paths and escapes folder names", async () => {
    const configs = layers(["./src/core/", "src/app.v2"]);

    expect(configs.map((entry) => entry.files)).toEqual([["src/core/**"]]);
    expect(
      await lint("src/core/a.js", 'import x from "../app.v2/b";', configs)
    ).toHaveLength(1);
    expect(
      await lint("src/core/a.js", 'import x from "../appxv2/b";', configs)
    ).toEqual([]);
  });

  it("adds no rules for a single layer", () => {
    expect(layers(["src/domain"])).toEqual([]);
  });

  it("rejects duplicate layer names and empty folders", () => {
    expect(() => layers(["src/domain", "lib/domain"])).toThrow(
      'two layers are named "domain"'
    );
    expect(() => layers(["/"])).toThrow('"/" is not a folder path');
  });
});
