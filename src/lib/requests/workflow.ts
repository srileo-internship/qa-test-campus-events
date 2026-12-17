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

/**
 * X1: an event in a department's own classroom is approved once the department (and security, when
 * needed) has approved; a shared venue also needs the events office, last.
 */
export function stateAfterDepartment(request: { endsAt: string; outsideGuests: number; attendance: number }, venueKind: VenueKind): RequestState {
  if (needsSecurity(request) || venueKind === "shared") return "department_approved";
  return "approved";
}
