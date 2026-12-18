/**
 * The entry point a delivery mechanism (HTTP, queue, CLI) calls. It turns a
 * transport-level request into a use case call and a transport-level result.
 */
export abstract class BaseController<HandlerRequest, HandlerResult> {
  public abstract execute(
    payload: HandlerRequest
  ): Promise<void | HandlerResult>;
}
