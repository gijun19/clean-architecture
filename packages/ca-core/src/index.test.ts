import { describe, expect, it } from "vitest";
import * as caCore from "./index";

// Smoke test only: proves the test runner and the public entry point work.
// Behavioural tests for each building block are still to be written.
describe("public API", () => {
  it("exposes the documented exports", () => {
    expect(Object.keys(caCore).sort()).toEqual([
      "AppErrors",
      "Domain",
      "Infra",
      "Interfaces",
      "Result",
      "UseCaseError",
      "shallowEqualArrays",
      "shallowEqualObjects",
    ]);
  });

  it("generates a UUID for a new UniqueEntityId", () => {
    const id = new caCore.Domain.UniqueEntityId();
    expect(id.value).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
    );
  });
});
