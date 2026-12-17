import type { Caller } from "@/lib/auth/caller";
import { RequestError } from "@/lib/requests/errors";
import type { ApprovalRepository, EventRequest } from "@/lib/requests/repository";
import { stateAfterDepartment } from "@/lib/requests/workflow";

// REQ-006: a department approver approves a submitted request from a club of their own department.

/** The request waiting at the caller's department step, or the refusal that applies. */
async function waitingForDepartment(caller: Caller, requestId: string, repo: ApprovalRepository, verb: "approve" | "send back") {
  if (caller.role !== "department_approver" || !caller.departmentId) throw new RequestError(403, `Only a department approver can ${verb} at this step.`);
  const found = await repo.findForDepartment(caller.departmentId, requestId);
  if (!found) throw new RequestError(404, "Not found.");
  if (found.request.state !== "submitted") {
    throw new RequestError(409, `This request is not waiting for its department: it is ${found.request.state.replace(/_/g, " ")}.`);
  }
  return { ...found, departmentId: caller.departmentId };
}

export async function approveAsDepartment(caller: Caller, requestId: string, repo: ApprovalRepository): Promise<EventRequest> {
  const found = await waitingForDepartment(caller, requestId, repo, "approve");
  return repo.moveState(caller, requestId, "submitted", stateAfterDepartment(found.request, found.venue, found.departmentId));
}

/**
 * REQ-028: the department approver sends a submitted request back with a comment. The organiser sees
 * the comment in the history and resubmits; the request then returns to the department (REQ-011).
 */
export async function sendBackAsDepartment(caller: Caller, requestId: string, comment: string, repo: ApprovalRepository): Promise<EventRequest> {
  await waitingForDepartment(caller, requestId, repo, "send back");
  return repo.moveState(caller, requestId, "submitted", "changes_requested", comment);
}
