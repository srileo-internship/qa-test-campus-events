import { describe, expect, it, vi } from "vitest";
import type { Caller } from "@/lib/auth/caller";
import { postSeries } from "@/lib/requests/handlers";
import type { EventRequest } from "@/lib/requests/repository";
import { createSeries, previewSeries, weeklyDates, type SeriesRepository } from "@/lib/requests/series";

const CLUB = "6f1c9d2e-1b7a-4c3e-9a51-2d8f0e4b7c11";
const organiser: Caller = { userId: "u-1", role: "organiser", clubId: CLUB };
const TODAY = "2027-01-01";
const base = {
  clubId: CLUB, venueId: "0a2b4c6d-8e0f-4a1b-9c3d-5e7f9a1b3c5d", title: "Robotics club meet",
  description: "Weekly meeting of the robotics club to build the line-follower contest entries.",
  eventDate: "2027-01-12", startsAt: "16:00", endsAt: "18:00", attendance: 40, outsideGuests: 0,
};

function fakeRepo(takenDates: string[] = []): SeriesRepository {
  return {
    venueSeats: vi.fn(async () => 120),
    slotTaken: vi.fn(async (_venue, date) => takenDates.includes(date)),
    createSeries: vi.fn(async (_caller: Caller, input, weeks: { week: number; eventDate: string }[]) =>
      weeks.map(({ eventDate }, i: number) => ({ ...input, eventDate, id: `r-${i}`, state: "draft" }) as EventRequest),
    ),
  };
}

describe("weekly dates", () => {
  it("steps 7 days at a time across month and year ends", () => {
    expect(weeklyDates("2027-01-26", 3)).toEqual(["2027-01-26", "2027-02-02", "2027-02-09"]);
    expect(weeklyDates("2027-12-21", 3)).toEqual(["2027-12-21", "2027-12-28", "2028-01-04"]);
  });

  it("passes a leap day in 2028", () => {
    expect(weeklyDates("2028-02-22", 2)).toEqual(["2028-02-22", "2028-02-29"]);
  });
});

describe("previewing a series (REQ-029)", () => {
  it("marks each week free, taken or too late", async () => {
    const preview = await previewSeries(organiser, { request: { ...base, eventDate: "2027-01-05" }, weeks: 3 }, fakeRepo(["2027-01-19"]), TODAY);
    expect(preview.map((week) => [week.week, week.eventDate, week.status])).toEqual([
      [1, "2027-01-05", "too_late"],
      [2, "2027-01-12", "free"],
      [3, "2027-01-19", "taken"],
    ]);
  });

  it("applies the 14-day notice to every week when outside guests come (C3)", async () => {
    const preview = await previewSeries(organiser, { request: { ...base, eventDate: "2027-01-12", outsideGuests: 1 }, weeks: 2 }, fakeRepo(), TODAY);
    expect(preview.map((week) => week.status)).toEqual(["too_late", "free"]);
  });

  it("applies the 14-day guest notice at its boundary to each week: 13 days too late, 14 days free", async () => {
    const preview = await previewSeries(organiser, { request: { ...base, eventDate: "2027-01-08", outsideGuests: 1 }, weeks: 2 }, fakeRepo(), "2026-12-25");
    expect(preview.map((week) => week.status)).toEqual(["free", "free"]);
    const late = await previewSeries(organiser, { request: { ...base, eventDate: "2027-01-07", outsideGuests: 1 }, weeks: 2 }, fakeRepo(), "2026-12-25");
    expect(late.map((week) => week.status)).toEqual(["too_late", "free"]);
  });

  it.each([
    [1, { weeks: "A series has at least 2 weeks." }],
    [9, { weeks: "A series has at most 8 weeks." }],
  ])("refuses %i weeks", async (weeks, fields) => {
    await expect(previewSeries(organiser, { request: base, weeks }, fakeRepo(), TODAY)).rejects.toMatchObject({ status: 400, fields });
  });

  it("answers 400 through the handler in the contract's Error shape, one message per failing field (G4 condition)", async () => {
    const response = await postSeries({ getCaller: async () => organiser, repo: fakeRepo(), today: () => TODAY }, "preview")(
      new Request("http://local/api/requests/series/preview", {
        method: "POST",
        body: JSON.stringify({ request: { ...base, title: "Meet", attendance: 0 }, weeks: 2 }),
      }),
    );
    expect(response.status).toBe(400);
    const body = await response.json();
    // openapi.yaml, Error: { error: string, fields: { [path]: string } }, nothing else.
    expect(Object.keys(body).sort()).toEqual(["error", "fields"]);
    expect(body).toEqual({
      error: "Some fields need attention.",
      fields: {
        "request.title": "The title needs at least 5 characters.",
        "request.attendance": "Expected attendance must be at least 1.",
      },
    });
  });

  it("names a bad field of the request by its path", async () => {
    await expect(previewSeries(organiser, { request: { ...base, title: "Meet" }, weeks: 2 }, fakeRepo(), TODAY)).rejects.toMatchObject({
      fields: { "request.title": "The title needs at least 5 characters." },
    });
  });

  it.each([
    [[0], "Week numbers start at 1."],
    [[9], "Week numbers go up to 8."],
    [[1, 2, 3, 4, 5, 6, 7, 8, 1], "Skip at most 8 weeks."],
    [[4], "Week 4 is not in a 3-week series."],
    [[2, 2], "Week 2 is listed more than once."],
  ])("refuses skipWeeks %j with the message on skipWeeks", async (skipWeeks, message) => {
    await expect(previewSeries(organiser, { request: base, weeks: 3, skipWeeks }, fakeRepo(), TODAY)).rejects.toMatchObject({ status: 400, fields: { skipWeeks: message } });
  });

  it("refuses a series without its request, on the request field", async () => {
    await expect(previewSeries(organiser, { weeks: 2 }, fakeRepo(), TODAY)).rejects.toMatchObject({ fields: { request: "Send the event's details as the request." } });
  });

  it("refuses a venue that cannot be found, on request.venueId, without checking any week", async () => {
    const repo = { ...fakeRepo(), venueSeats: vi.fn(async () => null) };
    await expect(previewSeries(organiser, { request: base, weeks: 2 }, repo, TODAY)).rejects.toMatchObject({
      status: 400,
      fields: { "request.venueId": "This venue is not available. Choose a venue from the list." },
    });
    expect(repo.slotTaken).not.toHaveBeenCalled();
  });

  it("refuses more people than the venue seats, once for the series", async () => {
    await expect(previewSeries(organiser, { request: { ...base, attendance: 121 }, weeks: 2 }, fakeRepo(), TODAY)).rejects.toMatchObject({
      status: 400,
      fields: { "request.attendance": "This venue seats 120; expected attendance cannot be higher." },
    });
  });

  it("refuses another club's series and a role that is not an organiser", async () => {
    await expect(previewSeries({ ...organiser, clubId: "other-club" }, { request: base, weeks: 2 }, fakeRepo(), TODAY)).rejects.toMatchObject({ status: 403 });
    await expect(previewSeries({ userId: "s", role: "security" }, { request: base, weeks: 2 }, fakeRepo(), TODAY)).rejects.toMatchObject({ status: 403 });
  });
});

describe("creating a series (REQ-029)", () => {
  it("creates every week as a draft when all are free", async () => {
    const repo = fakeRepo();
    const created = await createSeries(organiser, { request: base, weeks: 4 }, repo, TODAY);
    expect(created.map((request) => request.eventDate)).toEqual(["2027-01-12", "2027-01-19", "2027-01-26", "2027-02-02"]);
    expect(repo.createSeries).toHaveBeenCalledWith(organiser, base, expect.any(Array), 4);
  });

  it("refuses to save anything while a kept week is taken, and names it", async () => {
    const repo = fakeRepo(["2027-01-19"]);
    await expect(createSeries(organiser, { request: base, weeks: 3 }, repo, TODAY)).rejects.toMatchObject({
      status: 409,
      fields: { skipWeeks: "Skip week 2 (2027-01-19, taken), or change the time or venue." },
    });
    expect(repo.createSeries).not.toHaveBeenCalled();
  });

  it("refuses to save a series whose first kept week is inside the 14-day notice for guests", async () => {
    const repo = fakeRepo();
    await expect(createSeries(organiser, { request: { ...base, eventDate: "2027-01-12", outsideGuests: 2 }, weeks: 2 }, repo, TODAY)).rejects.toMatchObject({
      status: 409,
      fields: { skipWeeks: "Skip week 1 (2027-01-12, too late), or change the time or venue." },
    });
    expect(repo.createSeries).not.toHaveBeenCalled();
  });

  it("creates the other weeks when the taken week is skipped", async () => {
    const created = await createSeries(organiser, { request: base, weeks: 3, skipWeeks: [2] }, fakeRepo(["2027-01-19"]), TODAY);
    expect(created.map((request) => request.eventDate)).toEqual(["2027-01-12", "2027-01-26"]);
  });

  it("refuses to skip every week", async () => {
    await expect(createSeries(organiser, { request: base, weeks: 2, skipWeeks: [1, 2] }, fakeRepo(), TODAY)).rejects.toMatchObject({
      fields: { skipWeeks: "Keep at least one week." },
    });
  });

  it("answers 201 with the drafts through the handler, and 401 without a caller", async () => {
    const body = JSON.stringify({ request: base, weeks: 2 });
    const created = await postSeries({ getCaller: async () => organiser, repo: fakeRepo(), today: () => TODAY }, "create")(new Request("http://local/api/requests/series", { method: "POST", body }));
    expect(created.status).toBe(201);
    expect((await created.json()).items).toHaveLength(2);
    const anonymous = await postSeries({ getCaller: async () => null, repo: fakeRepo(), today: () => TODAY }, "create")(new Request("http://local/api/requests/series", { method: "POST", body }));
    expect(anonymous.status).toBe(401);
  });
});
