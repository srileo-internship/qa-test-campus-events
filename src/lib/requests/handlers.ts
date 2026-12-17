import type { Caller } from "@/lib/auth/caller";
import { errorResponse, invalid, unauthorised } from "@/lib/http/errors";
import { createDraft, listOwnRequests } from "@/lib/requests/drafts";
import { RequestError } from "@/lib/requests/errors";
import type { RequestRepository } from "@/lib/requests/repository";

// HTTP for /api/requests, independent of Next.js so it can be tested with a real database and an
// explicit caller. The route file only wires in the session and the repository.

export interface Deps {
  getCaller: () => Promise<Caller | null>;
  repo: RequestRepository;
}

async function respond(work: () => Promise<Response>): Promise<Response> {
  try {
    return await work();
  } catch (error) {
    if (error instanceof RequestError) return errorResponse(error.status, error.message, error.fields);
    // Log the event and the error's code only: a database error can carry the values it failed on.
    const code = (error as { code?: unknown }).code;
    console.error(JSON.stringify({ event: "requests_api_failed", code: typeof code === "string" ? code : "unknown" }));
    return errorResponse(500, "Something went wrong. Try again in a minute.");
  }
}

async function readJson(request: Request): Promise<{ ok: true; body: unknown } | { ok: false }> {
  try {
    return { ok: true, body: await request.json() };
  } catch {
    return { ok: false };
  }
}

export function postRequest(deps: Deps) {
  return (request: Request) =>
    respond(async () => {
      const caller = await deps.getCaller();
      if (!caller) return unauthorised();
      const json = await readJson(request);
      if (!json.ok) return invalid({ request: "Send the request as a JSON object with the event's details." });
      return Response.json(await createDraft(caller, json.body, deps.repo), { status: 201 });
    });
}

export function getRequests(deps: Deps) {
  return (request: Request) =>
    respond(async () => {
      const caller = await deps.getCaller();
      if (!caller) return unauthorised();
      return Response.json(await listOwnRequests(caller, new URL(request.url).searchParams, deps.repo));
    });
}
