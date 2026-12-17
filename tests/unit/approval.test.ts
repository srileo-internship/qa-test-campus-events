import { describe, expect, it, vi } from "vitest";
import type { Caller } from "@/lib/auth/caller";
import { approveAsDepartment, sendBackAsDepartment } from "@/lib/requests/approval";
import { postTransition } from "@/lib/requests/handlers";
import type { ApprovalRepository, EventRequest } from "@/lib/requests/repository";
import { parseTransitionInput } from "@/lib/requests/rules";
import { needsSecurity, stateAfterDepartment, type VenueKind } from "@/lib/requests/workflow";

const ID = "3c1d5e7f-9a1b-4c3d-8e5f-7a9b1c3d5e7f";
const DEPT = "9b8a7c6d-5e4f-4a3b-9c2d-1e0f9a8b7c6d";
const approver: Caller = { userId: "a-1", role: "department_approver", departmentId: DEPT };
const submitted: EventRequest = {
  id: ID, state: "submitted", clubId: "6f1c9d2e-1b7a-4c3e-9a51-2d8f0e4b7c11", venueId: "0a2b4c6d-8e0f-4a1b-9c3d-5e7f9a1b3c5d",
  title: "Robotics club meet", description: "Monthly meeting of the robotics club to plan the line-follower contest entries.",
  eventDate: "2027-01-20", startsAt: "16:00", endsAt: "18:00", attendance: 40, outsideGuests: 0,
  needsSecurity: false, lateCancellation: false,
};

const ownClassroom = { kind: "department_classroom" as VenueKind, departmentId: DEPT };

function fakeRepo(request: EventRequest | null = submitted, venue = ownClassroom): ApprovalRepository {
  return {
    findForDepartment: vi.fn(async () => (request ? { request, venue } : null)),
    moveState: vi.fn(async (_caller, _id, _from, to) => ({ ...(request as EventRequest), state: to })),
  };
}

describe("the security rule (X2, used after the department)", () => {
  it("needs security after 20:00, for any outside guest or above 200 people, and not at the boundaries", () => {
    expect(needsSecurity({ endsAt: "20:00", outsideGuests: 0, attendance: 200 })).toBe(false);
    expect(needsSecurity({ endsAt: "20:01", outsideGuests: 0, attendance: 10 })).toBe(true);
    expect(needsSecurity({ endsAt: "18:00", outsideGuests: 1, attendance: 10 })).toBe(true);
    expect(needsSecurity({ endsAt: "18:00", outsideGuests: 0, attendance: 201 })).toBe(true);
  });
});

describe("what follows the department's approval (X1)", () => {
  it("approves an event in the club's own department classroom that needs no security", () => {
    expect(stateAfterDepartment(submitted, ownClassroom, DEPT)).toBe("approved");
  });

  it("waits for the events office for a shared venue", () => {
    expect(stateAfterDepartment(submitted, { kind: "shared", departmentId: null }, DEPT)).toBe("department_approved");
  });

  it("waits for the events office when the classroom belongs to another department", () => {
    expect(stateAfterDepartment(submitted, { kind: "department_classroom", departmentId: "other-dept" }, DEPT)).toBe("department_approved");
  });

  it("waits for security in the own classroom when security is needed", () => {
    expect(stateAfterDepartment({ ...submitted, outsideGuests: 2 }, ownClassroom, DEPT)).toBe("department_approved");
  });
});

describe("department approval (REQ-006)", () => {
  it("moves a submitted classroom request to approved, from submitted", async () => {
    const repo = fakeRepo();
    await expect(approveAsDepartment(approver, ID, repo)).resolves.toMatchObject({ state: "approved" });
    expect(repo.moveState).toHaveBeenCalledWith(approver, ID, "submitted", "approved");
  });

  it("answers 404 for a request from another department's club", async () => {
    await expect(approveAsDepartment(approver, ID, fakeRepo(null))).rejects.toMatchObject({ status: 404 });
  });

  it("refuses an organiser or security, who cannot approve at this step", async () => {
    await expect(approveAsDepartment({ userId: "o-1", role: "organiser", clubId: "c" }, ID, fakeRepo())).rejects.toMatchObject({ status: 403 });
    await expect(approveAsDepartment({ userId: "s-1", role: "security" }, ID, fakeRepo())).rejects.toMatchObject({ status: 403 });
  });

  it("refuses a request that is not waiting for its department", async () => {
    const repo = fakeRepo({ ...submitted, state: "draft" });
    await expect(approveAsDepartment(approver, ID, repo)).rejects.toMatchObject({ status: 409, message: "This request is not waiting for its department: it is draft." });
    expect(repo.moveState).not.toHaveBeenCalled();
  });
});

describe("the transition body (schema at the boundary)", () => {
  it("accepts submit and approve and nothing else", () => {
    expect(parseTransitionInput({ action: "submit" })).toEqual({ ok: true, value: { action: "submit" } });
    expect(parseTransitionInput({ action: "approve" })).toEqual({ ok: true, value: { action: "approve" } });
    expect(parseTransitionInput({ action: "reject" })).toEqual({ ok: false, fields: { action: "This action is not available yet." } });
  });

  it("refuses an extra field by name and a body that is not an object", () => {
    expect(parseTransitionInput({ action: "approve", state: "approved" })).toEqual({ ok: false, fields: { state: "state cannot be sent with this action." } });
    expect(parseTransitionInput(null)).toEqual({ ok: false, fields: { action: "This action is not available yet." } });
  });

  it("routes approve to the department approval and answers 200", async () => {
    const approvals = fakeRepo();
    const response = await postTransition({ getCaller: async () => approver, repo: { findForClub: vi.fn(), venueSeats: vi.fn(), markSubmitted: vi.fn() }, approvals, clearance: { findWithVenue: vi.fn(async () => null), moveState: vi.fn() }, today: () => "2027-01-01" })(
      new Request(`http://local/api/requests/${ID}/transitions`, { method: "POST", body: JSON.stringify({ action: "approve" }) }),
      ID,
    );
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ state: "approved" });
  });
});

describe("sending a request back (REQ-028)", () => {
  it("moves a submitted request to changes requested with the approver's comment", async () => {
    const repo = fakeRepo();
    await sendBackAsDepartment(approver, ID, "Add the faculty coordinator's email.", repo);
    expect(repo.moveState).toHaveBeenCalledWith(approver, ID, "submitted", "changes_requested", "Add the faculty coordinator's email.");
  });

  it("refuses to send back another department's request (404) or one not waiting for the department (409)", async () => {
    await expect(sendBackAsDepartment(approver, ID, "Fix the time.", fakeRepo(null))).rejects.toMatchObject({ status: 404 });
    await expect(sendBackAsDepartment(approver, ID, "Fix the time.", fakeRepo({ ...submitted, state: "approved" }))).rejects.toMatchObject({ status: 409 });
  });

  it("refuses an empty or blank comment, and one over 1,000 characters, with the message on comment", () => {
    expect(parseTransitionInput({ action: "send_back", comment: "   " })).toEqual({ ok: false, fields: { comment: "Write what the organiser must change." } });
    expect(parseTransitionInput({ action: "send_back" })).toEqual({ ok: false, fields: { comment: "Write what the organiser must change." } });
    expect(parseTransitionInput({ action: "send_back", comment: "x".repeat(1001) })).toEqual({ ok: false, fields: { comment: "Keep the comment to 1,000 characters." } });
    expect(parseTransitionInput({ action: "send_back", comment: "x".repeat(1000) }).ok).toBe(true);
  });

  it("counts characters as people do: 1,000 emoji are accepted and 1,001 refused", () => {
    expect(parseTransitionInput({ action: "send_back", comment: "🎭".repeat(1000) }).ok).toBe(true);
    expect(parseTransitionInput({ action: "send_back", comment: "🎭".repeat(1001) })).toEqual({ ok: false, fields: { comment: "Keep the comment to 1,000 characters." } });
  });

  it("keeps each action's own refusal wording for the wrong role", async () => {
    const organiser = { userId: "o-1", role: "organiser" as const, clubId: "c" };
    await expect(approveAsDepartment(organiser, ID, fakeRepo())).rejects.toMatchObject({ message: "Only a department approver can approve at this step." });
    await expect(sendBackAsDepartment(organiser, ID, "Fix it.", fakeRepo())).rejects.toMatchObject({ message: "Only a department approver can send back at this step." });
  });

  it("refuses a comment sent with approve, by name", () => {
    expect(parseTransitionInput({ action: "approve", comment: "Looks fine" })).toEqual({ ok: false, fields: { comment: "comment cannot be sent with this action." } });
  });
});
