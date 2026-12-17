import type { FieldErrors } from "@/lib/requests/rules";

// Responses in the API contract's Error shape: { error, fields? }. Internal details are logged by the
// caller, never returned.

export function errorResponse(status: number, error: string, fields?: FieldErrors): Response {
  return Response.json(fields ? { error, fields } : { error }, { status });
}

export const invalid = (fields: FieldErrors) => errorResponse(400, "Some fields need attention.", fields);
export const unauthorised = () => errorResponse(401, "Sign in first.");
export const forbidden = () => errorResponse(403, "Your role cannot do this.");
export const notFound = () => errorResponse(404, "Not found.");
export const conflict = (error: string, fields?: FieldErrors) => errorResponse(409, error, fields);
