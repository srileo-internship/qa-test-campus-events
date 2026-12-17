import type { Caller } from "@/lib/auth/caller";
import { RequestError } from "@/lib/requests/errors";
import type { EventRequest, SubmissionRepository } from "@/lib/requests/repository";
import { parseRequestInput } from "@/lib/requests/rules";

// REQ-003: the organiser submits a draft (or a request sent back for changes). The rules that bind
// only at submission are checked here: the notice period, and the venue's seats (REQ-005).

export const NOTICE_DAYS = 7;
export const NOTICE_DAYS_WITH_GUESTS = 14;
const DAY_MS = 86_400_000;
const SUBMITTABLE = new Set(["draft", "changes_requested"]);

/** Whole days from today to the event, both as calendar dates in the college's time zone. */
export function daysUntil(eventDate: string, today: string): number {
  return Math.round((Date.parse(`${eventDate}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / DAY_MS);
}

/** The notice the event needs, or null when it is given. */
export function noticeProblem(eventDate: string, outsideGuests: number, today: string): string | null {
  const needed = outsideGuests > 0 ? NOTICE_DAYS_WITH_GUESTS : NOTICE_DAYS;
  if (daysUntil(eventDate, today) >= needed) return null;
  return outsideGuests > 0
    ? `Events with outside guests must be submitted at least ${NOTICE_DAYS_WITH_GUESTS} days ahead.`
    : `Events must be submitted at least ${NOTICE_DAYS} days ahead.`;
}

/** Today's date in India Standard Time, the college's time zone (assumption A3). */
export function collegeToday(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

/** The fields of a stored request that the field rules check (everything but its id and state). */
/**
 * REQ-005 for a single request and for a series: the venue must exist and seat everyone. Fail
 * closed: a venue that cannot be found is a refusal, never "no limit". The caller decides the
 * field's path (a series names it under "request.").
 */
export function seatProblem(seats: number | null, attendance: number): { field: "venueId" | "attendance"; message: string } | null {
  if (seats === null) return { field: "venueId", message: "This venue is not available. Choose a venue from the list." };
  if (attendance > seats) return { field: "attendance", message: `This venue seats ${seats}; expected attendance cannot be higher.` };
  return null;
}

const SYSTEM_FIELDS = ["id", "state", "needsSecurity", "lateCancellation"] as const;

/** The organiser's own fields of a stored request: everything except what the system sets or derives. */
function inputOf(request: EventRequest): Record<string, unknown> {
  const fields: Record<string, unknown> = { ...request };
  for (const key of SYSTEM_FIELDS) delete fields[key];
  return fields;
}

export async function submitRequest(caller: Caller, requestId: string, repo: SubmissionRepository, today: string): Promise<EventRequest> {
  if (caller.role !== "organiser" || !caller.clubId) throw new RequestError(403, "Only the club's organiser can submit a request.");
  const request = await repo.findForClub(caller.clubId, requestId);
  if (!request) throw new RequestError(404, "Not found.");
  if (!SUBMITTABLE.has(request.state)) throw new RequestError(409, `A ${request.state.replace(/_/g, " ")} request cannot be submitted.`);

  // The stored draft was valid when saved; check it again, because the rules may have tightened.
  const parsed = parseRequestInput(inputOf(request));
  if (!parsed.ok) throw new RequestError(400, "Some fields need attention.", parsed.fields);

  const late = noticeProblem(request.eventDate, request.outsideGuests, today);
  if (late) throw new RequestError(400, "This request is too late.", { eventDate: late });
  const seats = seatProblem(await repo.venueSeats(request.venueId), request.attendance);
  if (seats) throw new RequestError(400, "Some fields need attention.", { [seats.field]: seats.message });
  return repo.markSubmitted(caller, request.id, request.state);
}
