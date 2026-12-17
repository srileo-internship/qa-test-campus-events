import type { Caller } from "@/lib/auth/caller";
import { errorResponse, invalid, unauthorised } from "@/lib/http/errors";
import { createDraft, listOwnRequests } from "@/lib/requests/drafts";
import { RequestError } from "@/lib/requests/errors";
import { approveAsDepartment, sendBackAsDepartment } from "@/lib/requests/approval";
import { clearAsSecurity } from "@/lib/requests/clearance";
import { createSeries, previewSeries, type SeriesRepository } from "@/lib/requests/series";
import { StateChanged, VenueTaken, type ApprovalRepository, type ClearanceRepository, type RequestRepository, type SubmissionRepository } from "@/lib/requests/repository";
import { parseTransitionInput, VENUE_GAP_MINUTES } from "@/lib/requests/rules";
import { collegeToday, submitRequest } from "@/lib/requests/submission";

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
    if (error instanceof StateChanged) return errorResponse(409, "The request changed meanwhile. Reload it and try again.");
    if (error instanceof VenueTaken) {
      return errorResponse(409, "The venue is taken at that time.", {
        startsAt: `Another event holds this venue at an overlapping time, or less than ${VENUE_GAP_MINUTES} minutes before or after. Choose another time or venue.`,
      });
    }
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

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface TransitionDeps {
  getCaller: () => Promise<Caller | null>;
  repo: SubmissionRepository;
  approvals: ApprovalRepository;
  clearance: ClearanceRepository;
  today: () => string;
}

export function postTransition(deps: TransitionDeps) {
  return (request: Request, requestId: string) =>
    respond(async () => {
      const caller = await deps.getCaller();
      if (!caller) return unauthorised();
      if (!UUID.test(requestId)) return errorResponse(404, "Not found.");
      const json = await readJson(request);
      const input = parseTransitionInput(json.ok ? json.body : null);
      if (!input.ok) return invalid(input.fields);
      switch (input.value.action) {
        case "submit":
          return Response.json(await submitRequest(caller, requestId, deps.repo, deps.today()));
        case "approve":
          return Response.json(await approveAsDepartment(caller, requestId, deps.approvals));
        case "send_back":
          return Response.json(await sendBackAsDepartment(caller, requestId, input.value.comment, deps.approvals));
        case "clear":
          return Response.json(await clearAsSecurity(caller, requestId, deps.clearance));
      }
    });
}

export const defaultToday = () => collegeToday();

export interface SeriesDeps {
  getCaller: () => Promise<Caller | null>;
  repo: SeriesRepository;
  today: () => string;
}

/** POST /api/requests/series/preview and POST /api/requests/series (CR-001, REQ-029). */
export function postSeries(deps: SeriesDeps, mode: "preview" | "create") {
  return (request: Request) =>
    respond(async () => {
      const caller = await deps.getCaller();
      if (!caller) return unauthorised();
      const json = await readJson(request);
      if (!json.ok) return invalid({ request: "Send the series as a JSON object." });
      if (mode === "preview") return Response.json({ weeks: await previewSeries(caller, json.body, deps.repo, deps.today()) });
      return Response.json({ items: await createSeries(caller, json.body, deps.repo, deps.today()) }, { status: 201 });
    });
}
