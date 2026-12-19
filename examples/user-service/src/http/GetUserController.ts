import type { Controller } from "@gijun19/ca-core/adapters";
import { errorResponse, type HttpResponse } from "@gijun19/ca-core/express";
import type { GetUser, GetUserInput } from "../application/GetUser.ts";

export class GetUserController implements Controller<
  GetUserInput,
  HttpResponse
> {
  private readonly getUser: GetUser;

  constructor(getUser: GetUser) {
    this.getUser = getUser;
  }

  async handle(input: GetUserInput): Promise<HttpResponse> {
    const result = await this.getUser.execute(input);

    if (result.isFail) return errorResponse(result.error);

    const user = result.value;
    return {
      status: 200,
      body: { id: user.id.value, email: user.email.value, name: user.name },
    };
  }
}
