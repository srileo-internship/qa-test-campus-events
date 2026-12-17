import type { Caller } from "@/lib/auth/caller";
import { RequestError } from "@/lib/requests/errors";
import type { ApprovalRepository, EventRequest } from "@/lib/requests/repository";
import { stateAfterDepartment } from "@/lib/requests/workflow";

// REQ-006: a department approver approves a submitted request from a club of their own department.

export async function approveAsDepartment(caller: Caller, requestId: string, repo: ApprovalRepository): Promise<EventRequest> {
  if (caller.role !== "department_approver" || !caller.departmentId) throw new RequestError(403, "Only a department approver can approve at this step.");
  const found = await repo.findForDepartment(caller.departmentId, requestId);
  if (!found) throw new RequestError(404, "Not found.");
  if (found.request.state !== "submitted") {
    throw new RequestError(409, `This request is not waiting for its department: it is ${found.request.state.replace(/_/g, " ")}.`);
  }
  return repo.moveState(caller, requestId, "submitted", stateAfterDepartment(found.request, found.venue, caller.departmentId));
}
