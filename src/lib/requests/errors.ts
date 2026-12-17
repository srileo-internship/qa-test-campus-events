import type { FieldErrors } from "@/lib/requests/rules";

/** A rule the caller broke; the route turns it into the API's Error response. */
export class RequestError extends Error {
  constructor(
    readonly status: 400 | 403 | 404 | 409,
    message: string,
    readonly fields?: FieldErrors,
  ) {
    super(message);
    this.name = "RequestError";
  }
}
