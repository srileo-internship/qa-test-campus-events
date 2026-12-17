import type { Caller } from "@/lib/auth/caller";
import { RequestError } from "@/lib/requests/errors";
import { REQUEST_STATES, type EventRequest, type ListFilter, type RequestRepository, type RequestState } from "@/lib/requests/repository";
import { parseRequestInput } from "@/lib/requests/rules";

// REQ-002: an organiser saves a draft for their own club. Drafts are checked against the field
// rules (REQ-026) now; the timing rules (notice, venue clash, capacity) bind at submission (#6, #7).

export const PAGE_SIZE_MAX = 50;

export async function createDraft(caller: Caller, raw: unknown, repo: RequestRepository): Promise<EventRequest> {
  if (caller.role !== "organiser" || !caller.clubId) throw new RequestError(403, "Only a club's organiser can create a request.");
  const parsed = parseRequestInput(raw);
  if (!parsed.ok) throw new RequestError(400, "Some fields need attention.", parsed.fields);
  if (parsed.value.clubId !== caller.clubId) {
    throw new RequestError(403, "You can create requests only for your own club.", { clubId: "Choose your own club." });
  }
  if (!(await repo.venueExists(parsed.value.venueId))) {
    throw new RequestError(400, "Some fields need attention.", { venueId: "Choose a venue from the list." });
  }
  return repo.createDraft(caller, parsed.value);
}

export const PAGE_MAX = 10_000;
const WHOLE = /^[1-9][0-9]{0,4}$/;

/**
 * Read and check the page and pageSize query parameters (1-based, at most 50 a page). Only plain
 * whole numbers pass: "", "1e2" and "0x10" are refused, and page is bounded so the offset can
 * never overflow in the database.
 */
export function readPage(params: URLSearchParams): { page: number; pageSize: number } {
  const read = (name: string, fallback: number, max: number) => {
    const raw = params.get(name);
    if (raw === null) return fallback;
    return WHOLE.test(raw) && Number(raw) <= max ? Number(raw) : null;
  };
  const page = read("page", 1, PAGE_MAX);
  const pageSize = read("pageSize", 20, PAGE_SIZE_MAX);
  const fields: Record<string, string> = {};
  if (page === null) fields.page = `page must be a whole number from 1 to ${PAGE_MAX}.`;
  if (pageSize === null) fields.pageSize = `pageSize must be a whole number from 1 to ${PAGE_SIZE_MAX}.`;
  if (page === null || pageSize === null) throw new RequestError(400, "The paging parameters are not valid.", fields);
  return { page, pageSize };
}

export async function listOwnRequests(caller: Caller, params: URLSearchParams, repo: RequestRepository) {
  if (caller.role !== "organiser" || !caller.clubId) throw new RequestError(403, "Only a club's organiser has a request list.");
  const page = readPage(params);
  const filter = readFilter(params);
  const { items, total } = await repo.listForClub(caller.clubId, page, filter);
  return { items, page: page.page, pageSize: page.pageSize, total };
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Read the optional state and venueId filters (openapi.yaml, listRequests). Unknown values are refused, not ignored. */
export function readFilter(params: URLSearchParams): ListFilter {
  const state = params.get("state");
  const venueId = params.get("venueId");
  const fields: Record<string, string> = {};
  if (state !== null && !(REQUEST_STATES as readonly string[]).includes(state)) fields.state = `state must be one of: ${REQUEST_STATES.join(", ")}.`;
  if (venueId !== null && !UUID.test(venueId)) fields.venueId = "venueId must be a venue's ID.";
  if (Object.keys(fields).length) throw new RequestError(400, "The filters are not valid.", fields);
  return {
    ...(state !== null ? { state: state as RequestState } : {}),
    ...(venueId !== null ? { venueId } : {}),
  };
}
