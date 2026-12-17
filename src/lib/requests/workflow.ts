import type { RequestState } from "@/lib/requests/repository";

// What happens after an approval, from srs.md (Workflow states) and the agreed resolutions X1 and X2.
// Pure: the caller loads the request and the venue, this decides the next state.

/** X2: security must clear an event that ends after 20:00, has any outside guest or more than 200 people. */
export const SECURITY_AFTER = "20:00";
export const SECURITY_ATTENDANCE = 200;

export function needsSecurity(request: { endsAt: string; outsideGuests: number; attendance: number }): boolean {
  return request.endsAt > SECURITY_AFTER || request.outsideGuests > 0 || request.attendance > SECURITY_ATTENDANCE;
}

export type VenueKind = "shared" | "department_classroom";

export interface VenueOwnership {
  kind: VenueKind;
  /** The department a classroom belongs to; null for a shared venue. */
  departmentId: string | null;
}

/**
 * X1: an event in the club's own department classroom is approved once its department (and security,
 * when needed) has approved. Every other venue, a shared one or another department's classroom, also
 * needs the events office, last. Times are zero-padded HH:MM (enforced by requestInputSchema and
 * stored as time), so comparing them as strings is exact.
 */
export function stateAfterDepartment(
  request: { endsAt: string; outsideGuests: number; attendance: number },
  venue: VenueOwnership,
  clubDepartmentId: string,
): RequestState {
  const ownClassroom = venue.kind === "department_classroom" && venue.departmentId === clubDepartmentId;
  if (needsSecurity(request) || !ownClassroom) return "department_approved";
  return "approved";
}

/** After security clears a request: the club's own classroom is approved; any other venue waits for the events office. */
export function stateAfterSecurity(venue: VenueOwnership, clubDepartmentId: string): RequestState {
  return venue.kind === "department_classroom" && venue.departmentId === clubDepartmentId ? "approved" : "security_cleared";
}
