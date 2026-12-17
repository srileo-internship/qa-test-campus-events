import type { Caller } from "@/lib/auth/caller";
import { RequestError } from "@/lib/requests/errors";
import type { ClearanceRepository, EventRequest } from "@/lib/requests/repository";
import { needsSecurity, stateAfterSecurity } from "@/lib/requests/workflow";

// REQ-007: a request that needs security (X2) waits after the department's approval until security
// clears it. Security conditions (REQ-008) arrive with their own story.

export async function clearAsSecurity(caller: Caller, requestId: string, repo: ClearanceRepository): Promise<EventRequest> {
  if (caller.role !== "security") throw new RequestError(403, "Only security can clear a request.");
  const found = await repo.findWithVenue(requestId);
  if (!found) throw new RequestError(404, "Not found.");
  if (found.request.state !== "department_approved") {
    throw new RequestError(409, `This request is not waiting for security: it is ${found.request.state.replace(/_/g, " ")}.`);
  }
  if (!needsSecurity(found.request)) throw new RequestError(409, "This request does not need security clearance.");
  return repo.moveState(caller, requestId, "department_approved", stateAfterSecurity(found.venue, found.clubDepartmentId));
}
