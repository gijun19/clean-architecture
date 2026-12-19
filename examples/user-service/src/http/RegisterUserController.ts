import type { Controller } from "@gijun19/ca-core/adapters";
import { errorResponse, type HttpResponse } from "@gijun19/ca-core/express";
import type {
  RegisterUser,
  RegisterUserInput,
} from "../application/RegisterUser.ts";

export class RegisterUserController implements Controller<
  RegisterUserInput,
  HttpResponse
> {
  private readonly registerUser: RegisterUser;

  constructor(registerUser: RegisterUser) {
    this.registerUser = registerUser;
  }

  async handle(input: RegisterUserInput): Promise<HttpResponse> {
    const result = await this.registerUser.execute(input);

    if (result.isFail) return errorResponse(result.error);

    const id = result.value.id.value;
    return {
      status: 201,
      body: { id },
      headers: { location: `/users/${id}` },
    };
  }
}
