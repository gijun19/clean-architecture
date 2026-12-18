/**
 * Conventions for the outer layers. These are interfaces only: they give
 * adapters a common shape without adding behaviour.
 */

/** Translates between a domain object and its stored representation. */
export interface Mapper<Domain, Persistence> {
  toDomain(raw: Persistence): Domain;
  toPersistence(domain: Domain): Persistence;
}

/**
 * The entry point a delivery mechanism (HTTP, queue, CLI) calls. It turns a
 * transport-level request into a use case call and a transport-level
 * response.
 */
export interface Controller<Request, Response> {
  handle(request: Request): Response | Promise<Response>;
}
