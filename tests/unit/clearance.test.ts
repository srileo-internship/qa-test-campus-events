import { describe, expect, it, vi } from "vitest";
import type { Caller } from "@/lib/auth/caller";
import { clearAsSecurity } from "@/lib/requests/clearance";
import type { ClearanceRepository, EventRequest } from "@/lib/requests/repository";
import { parseTransitionInput } from "@/lib/requests/rules";
import { stateAfterSecurity, type VenueOwnership } from "@/lib/requests/workflow";

const ID = "3c1d5e7f-9a1b-4c3d-8e5f-7a9b1c3d5e7f";
const DEPT = "9b8a7c6d-5e4f-4a3b-9c2d-1e0f9a8b7c6d";
const security: Caller = { userId: "s-1", role: "security" };
const lateEvent: EventRequest = {
  id: ID, state: "department_approved", clubId: "6f1c9d2e-1b7a-4c3e-9a51-2d8f0e4b7c11", venueId: "0a2b4c6d-8e0f-4a1b-9c3d-5e7f9a1b3c5d",
  title: "Cultural night", description: "An evening of music and dance by the cultural club with a guest band.",
  eventDate: "2027-01-20", startsAt: "18:00", endsAt: "21:00", attendance: 150, outsideGuests: 4,
  needsSecurity: true, lateCancellation: false,
};
const ownRoom: VenueOwnership = { kind: "department_classroom", departmentId: DEPT };
const hall: VenueOwnership = { kind: "shared", departmentId: null };

function fakeRepo(request: EventRequest | null = lateEvent, venue: VenueOwnership = hall): ClearanceRepository {
  return {
    findWithVenue: vi.fn(async () => (request ? { request, venue, clubDepartmentId: DEPT } : null)),
    moveState: vi.fn(async (_caller, _id, _from, to) => ({ ...(request as EventRequest), state: to })),
  };
}

describe("after security clears (X1)", () => {
  it("approves the club's own classroom and sends any other venue on to the events office", () => {
    expect(stateAfterSecurity(ownRoom, DEPT)).toBe("approved");
    expect(stateAfterSecurity(hall, DEPT)).toBe("security_cleared");
    expect(stateAfterSecurity({ kind: "department_classroom", departmentId: "other" }, DEPT)).toBe("security_cleared");
  });
});

describe("security clearance (REQ-007)", () => {
  it("clears a late event with guests in a shared hall, which then waits for the events office", async () => {
    const repo = fakeRepo();
    await expect(clearAsSecurity(security, ID, repo)).resolves.toMatchObject({ state: "security_cleared" });
    expect(repo.moveState).toHaveBeenCalledWith(security, ID, "department_approved", "security_cleared");
  });

  it("approves outright when the event is in the club's own classroom", async () => {
    await expect(clearAsSecurity(security, ID, fakeRepo(lateEvent, ownRoom))).resolves.toMatchObject({ state: "approved" });
  });

  it("refuses a request that does not need security", async () => {
    const repo = fakeRepo({ ...lateEvent, endsAt: "20:00", outsideGuests: 0, attendance: 200 });
    await expect(clearAsSecurity(security, ID, repo)).rejects.toMatchObject({ status: 409, message: "This request does not need security clearance." });
    expect(repo.moveState).not.toHaveBeenCalled();
  });

  it("refuses a request that has not passed its department", async () => {
    await expect(clearAsSecurity(security, ID, fakeRepo({ ...lateEvent, state: "submitted" }))).rejects.toMatchObject({ status: 409 });
  });

  it.each([
    ["ends at 20:01", { endsAt: "20:01", outsideGuests: 0, attendance: 200 }],
    ["has one outside guest", { endsAt: "20:00", outsideGuests: 1, attendance: 200 }],
    ["expects 201 people", { endsAt: "20:00", outsideGuests: 0, attendance: 201 }],
  ])("clears a request that just crosses a limit: it %s", async (_label, change) => {
    await expect(clearAsSecurity(security, ID, fakeRepo({ ...lateEvent, ...change }))).resolves.toMatchObject({ state: "security_cleared" });
  });

  it("refuses any role but security", async () => {
    await expect(clearAsSecurity({ userId: "a-1", role: "department_approver", departmentId: DEPT }, ID, fakeRepo())).rejects.toMatchObject({ status: 403 });
  });

  it("answers 404 for a request that does not exist", async () => {
    await expect(clearAsSecurity(security, ID, fakeRepo(null))).rejects.toMatchObject({ status: 404 });
  });

  it("accepts clear with no other field", () => {
    expect(parseTransitionInput({ action: "clear" })).toEqual({ ok: true, value: { action: "clear" } });
    expect(parseTransitionInput({ action: "clear", comment: "ok" })).toEqual({ ok: false, fields: { comment: "comment cannot be sent with this action." } });
  });
});
