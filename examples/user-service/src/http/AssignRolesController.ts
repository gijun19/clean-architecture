import type { Controller } from "@gijun19/ca-core/adapters";
import { errorResponse, type HttpResponse } from "@gijun19/ca-core/express";
import type {
  AssignRoles,
  AssignRolesInput,
} from "../application/AssignRoles.ts";
import { userBody } from "./userBody.ts";

export class AssignRolesController implements Controller<
  AssignRolesInput,
  HttpResponse
> {
  private readonly assignRoles: AssignRoles;

  constructor(assignRoles: AssignRoles) {
    this.assignRoles = assignRoles;
  }

  async handle(input: AssignRolesInput): Promise<HttpResponse> {
    const result = await this.assignRoles.execute(input);

    if (result.isFail) return errorResponse(result.error);

    return { status: 200, body: userBody(result.value) };
  }
}
