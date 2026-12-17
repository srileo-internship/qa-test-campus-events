import { describe, expect, it, vi } from "vitest";
import type { Caller } from "@/lib/auth/caller";
import { postTransition } from "@/lib/requests/handlers";
import type { EventRequest, SubmissionRepository } from "@/lib/requests/repository";
import { StateChanged, VenueTaken } from "@/lib/requests/repository";
import { collegeToday, daysUntil, noticeProblem, seatProblem, submitRequest } from "@/lib/requests/submission";

const CLUB = "6f1c9d2e-1b7a-4c3e-9a51-2d8f0e4b7c11";
const ID = "3c1d5e7f-9a1b-4c3d-8e5f-7a9b1c3d5e7f";
const TODAY = "2027-01-01";
const organiser: Caller = { userId: "u-1", role: "organiser", clubId: CLUB };
const draft: EventRequest = {
  id: ID,
  state: "draft",
  clubId: CLUB,
  venueId: "0a2b4c6d-8e0f-4a1b-9c3d-5e7f9a1b3c5d",
  title: "Robotics club meet",
  description: "Monthly meeting of the robotics club to plan the line-follower contest entries.",
  eventDate: "2027-01-08",
  startsAt: "16:00",
  endsAt: "18:00",
  attendance: 40,
  outsideGuests: 0,
  needsSecurity: false,
  lateCancellation: false,
};

function fakeRepo(request: EventRequest | null = draft, seats: number | null = 120): SubmissionRepository {
  return {
    findForClub: vi.fn(async () => request),
    venueSeats: vi.fn(async () => seats),
    markSubmitted: vi.fn(async () => ({ ...(request as EventRequest), state: "submitted" as const })),
  };
}

describe("the notice period (REQ-003)", () => {
  it("counts whole calendar days", () => {
    expect(daysUntil("2027-01-08", TODAY)).toBe(7);
    expect(daysUntil("2027-03-01", "2027-02-28")).toBe(1);
  });

  it("accepts exactly 7 days without guests and refuses 6", () => {
    expect(noticeProblem("2027-01-08", 0, TODAY)).toBeNull();
    expect(noticeProblem("2027-01-07", 0, TODAY)).toBe("Events must be submitted at least 7 days ahead.");
  });

  it("asks 14 days when any outside guest comes: accepts 14 and refuses 13", () => {
    expect(noticeProblem("2027-01-15", 1, TODAY)).toBeNull();
    expect(noticeProblem("2027-01-14", 1, TODAY)).toBe("Events with outside guests must be submitted at least 14 days ahead.");
  });

  it("refuses an event that is already in the past", () => {
    expect(noticeProblem("2026-12-31", 0, TODAY)).not.toBeNull();
  });

  it("reads today in India Standard Time, not UTC", () => {
    // 20:00 UTC on 31 December is already 1 January in Kolkata.
    expect(collegeToday(new Date("2026-12-31T20:00:00Z"))).toBe("2027-01-01");
  });
});

describe("submitting a request (REQ-003)", () => {
  it("submits a draft that meets every rule", async () => {
    const repo = fakeRepo();
    await expect(submitRequest(organiser, ID, repo, TODAY)).resolves.toMatchObject({ state: "submitted" });
    expect(repo.markSubmitted).toHaveBeenCalledWith(organiser, ID, "draft");
  });

  it("refuses a request inside the notice period, with the message on the date", async () => {
    await expect(submitRequest(organiser, ID, fakeRepo({ ...draft, eventDate: "2027-01-05" }), TODAY)).rejects.toMatchObject({
      status: 400,
      fields: { eventDate: "Events must be submitted at least 7 days ahead." },
    });
  });

  it("refuses more people than the venue seats (REQ-005), and accepts exactly the seats", async () => {
    await expect(submitRequest(organiser, ID, fakeRepo({ ...draft, attendance: 121 }), TODAY)).rejects.toMatchObject({
      fields: { attendance: "This venue seats 120; expected attendance cannot be higher." },
    });
    await expect(submitRequest(organiser, ID, fakeRepo({ ...draft, attendance: 120 }), TODAY)).resolves.toMatchObject({ state: "submitted" });
  });

  it("refuses when the venue cannot be found, instead of skipping the seat rule", async () => {
    const repo = fakeRepo(draft, null);
    await expect(submitRequest(organiser, ID, repo, TODAY)).rejects.toMatchObject({
      status: 400,
      fields: { venueId: "This venue is not available. Choose a venue from the list." },
    });
    expect(repo.markSubmitted).not.toHaveBeenCalled();
  });

  it("re-checks the stored draft against the field rules and returns their messages", async () => {
    const repo = fakeRepo({ ...draft, title: "Meet" });
    await expect(submitRequest(organiser, ID, repo, TODAY)).rejects.toMatchObject({
      status: 400,
      fields: { title: "The title needs at least 5 characters." },
    });
    expect(repo.markSubmitted).not.toHaveBeenCalled();
  });

  it("answers 404 for another club's request, so its existence is not confirmed", async () => {
    await expect(submitRequest(organiser, ID, fakeRepo(null), TODAY)).rejects.toMatchObject({ status: 404 });
  });

  it("refuses a request that is not a draft or sent back", async () => {
    await expect(submitRequest(organiser, ID, fakeRepo({ ...draft, state: "approved" }), TODAY)).rejects.toMatchObject({ status: 409 });
  });

  it("resubmits a request that was sent back for changes", async () => {
    const repo = fakeRepo({ ...draft, state: "changes_requested" });
    await submitRequest(organiser, ID, repo, TODAY);
    expect(repo.markSubmitted).toHaveBeenCalledWith(organiser, ID, "changes_requested");
  });

  it("refuses a role that is not an organiser", async () => {
    await expect(submitRequest({ userId: "u-9", role: "department_approver", departmentId: "d-1" }, ID, fakeRepo(), TODAY)).rejects.toMatchObject({ status: 403 });
  });
});

describe("POST /api/requests/{id}/transitions", () => {
  const call = (body: string, id = ID, repo = fakeRepo(), caller: Caller | null = organiser) =>
    postTransition({ getCaller: async () => caller, repo, approvals: { findForDepartment: vi.fn(async () => null), moveState: vi.fn() }, clearance: { findWithVenue: vi.fn(async () => null), moveState: vi.fn() }, today: () => TODAY })(new Request(`http://local/api/requests/${id}/transitions`, { method: "POST", body }), id);

  it("answers 200 with the submitted request", async () => {
    const response = await call(JSON.stringify({ action: "submit" }));
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ id: ID, state: "submitted" });
  });

  it("answers 401 without a caller", async () => {
    expect((await call(JSON.stringify({ action: "submit" }), ID, fakeRepo(), null)).status).toBe(401);
  });

  it("answers 404 for an id that is not a UUID, without querying", async () => {
    const repo = fakeRepo();
    expect((await call(JSON.stringify({ action: "submit" }), "42", repo)).status).toBe(404);
    expect(repo.findForClub).not.toHaveBeenCalled();
  });

  it("answers 400 on the action field for an action this release does not support", async () => {
    const response = await call(JSON.stringify({ action: "reject" }));
    expect(response.status).toBe(400);
    expect((await response.json()).fields).toEqual({ action: "This action is not available yet." });
  });

  it("answers 409 when the request changed between reading and writing", async () => {
    const repo = fakeRepo();
    repo.markSubmitted = vi.fn(async () => { throw new StateChanged(); });
    const response = await call(JSON.stringify({ action: "submit" }), ID, repo);
    expect(response.status).toBe(409);
  });

  it("answers 409 with the message on the start time when the venue is taken", async () => {
    const repo = fakeRepo();
    repo.markSubmitted = vi.fn(async () => { throw new VenueTaken(); });
    const response = await call(JSON.stringify({ action: "submit" }), ID, repo);
    expect(response.status).toBe(409);
    expect((await response.json()).fields).toEqual({
      startsAt: "Another event holds this venue at an overlapping time, or less than 30 minutes before or after. Choose another time or venue.",
    });
  });
});

describe("the seat rule shared by requests and series (REQ-005)", () => {
  it("accepts exactly the seats and refuses one more, with the seats in the message", () => {
    expect(seatProblem(120, 120)).toBeNull();
    expect(seatProblem(120, 121)).toEqual({ field: "attendance", message: "This venue seats 120; expected attendance cannot be higher." });
  });

  it("refuses a venue that cannot be found instead of treating it as unlimited", () => {
    expect(seatProblem(null, 1)).toEqual({ field: "venueId", message: "This venue is not available. Choose a venue from the list." });
  });
});
