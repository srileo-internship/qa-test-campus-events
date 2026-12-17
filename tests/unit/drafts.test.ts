import { describe, expect, it, vi } from "vitest";
import type { Caller } from "@/lib/auth/caller";
import { createDraft, readPage } from "@/lib/requests/drafts";
import { getRequests, postRequest } from "@/lib/requests/handlers";
import type { EventRequest, RequestRepository } from "@/lib/requests/repository";

const CLUB = "6f1c9d2e-1b7a-4c3e-9a51-2d8f0e4b7c11";
const OTHER_CLUB = "7a2d0e3f-2c8b-4d4f-8b62-3e9a1f5c8d22";
const VENUE = "0a2b4c6d-8e0f-4a1b-9c3d-5e7f9a1b3c5d";
const organiser: Caller = { userId: "u-1", role: "organiser", clubId: CLUB };
const input = {
  clubId: CLUB,
  venueId: VENUE,
  title: "Robotics club meet",
  description: "Monthly meeting of the robotics club to plan the line-follower contest entries.",
  eventDate: "2027-01-20",
  startsAt: "16:00",
  endsAt: "18:00",
  attendance: 40,
  outsideGuests: 0,
};

function fakeRepo(overrides: Partial<RequestRepository> = {}): RequestRepository {
  return {
    venueExists: vi.fn(async () => true),
    createDraft: vi.fn(async (_caller, value) => ({ ...value, id: "r-1", state: "draft" }) as EventRequest),
    listForClub: vi.fn(async () => ({ items: [], total: 0 })),
    ...overrides,
  };
}

const post = (body: string) => new Request("http://local/api/requests", { method: "POST", body, headers: { "content-type": "application/json" } });

describe("saving a draft (REQ-002)", () => {
  it("saves a valid draft for the organiser's own club as a draft", async () => {
    const repo = fakeRepo();
    const saved = await createDraft(organiser, input, repo);
    expect(saved).toMatchObject({ id: "r-1", state: "draft", title: "Robotics club meet" });
    expect(repo.createDraft).toHaveBeenCalledWith(organiser, input);
  });

  it("refuses a draft for another club, without saving", async () => {
    const repo = fakeRepo();
    await expect(createDraft(organiser, { ...input, clubId: OTHER_CLUB }, repo)).rejects.toMatchObject({ status: 403, fields: { clubId: "Choose your own club." } });
    expect(repo.createDraft).not.toHaveBeenCalled();
  });

  it("refuses a draft from a role that is not an organiser, without saving", async () => {
    const repo = fakeRepo();
    await expect(createDraft({ userId: "u-2", role: "security" }, input, repo)).rejects.toMatchObject({ status: 403 });
    expect(repo.createDraft).not.toHaveBeenCalled();
  });

  it("refuses a draft for a venue that does not exist, without saving", async () => {
    const repo = fakeRepo({ venueExists: vi.fn(async () => false) });
    await expect(createDraft(organiser, input, repo)).rejects.toMatchObject({ status: 400, fields: { venueId: "Choose a venue from the list." } });
    expect(repo.createDraft).not.toHaveBeenCalled();
  });

  it("returns the field rules' messages for an invalid draft", async () => {
    await expect(createDraft(organiser, { ...input, title: "Meet" }, fakeRepo())).rejects.toMatchObject({
      status: 400,
      fields: { title: "The title needs at least 5 characters." },
    });
  });
});

describe("paging parameters", () => {
  it("defaults to page 1 of 20 and accepts the limits", () => {
    expect(readPage(new URLSearchParams())).toEqual({ page: 1, pageSize: 20 });
    expect(readPage(new URLSearchParams("page=3&pageSize=50"))).toEqual({ page: 3, pageSize: 50 });
  });

  it.each(["0", "1.5", "", "1e2", "0x10", " 2", "-1", "10001", "1000000000000000000"])("refuses page=%j with a message on page", (value) => {
    expect(() => readPage(new URLSearchParams({ page: value }))).toThrow(
      expect.objectContaining({ status: 400, fields: { page: "page must be a whole number from 1 to 10000." } }),
    );
  });

  it.each(["0", "51", "", "2e1"])("refuses pageSize=%j with a message on pageSize", (value) => {
    expect(() => readPage(new URLSearchParams({ pageSize: value }))).toThrow(
      expect.objectContaining({ fields: { pageSize: "pageSize must be a whole number from 1 to 50." } }),
    );
  });

  it("accepts the largest page", () => {
    expect(readPage(new URLSearchParams("page=10000"))).toEqual({ page: 10000, pageSize: 20 });
  });
});

describe("/api/requests handlers", () => {
  it("answers 401 without a signed-in caller, before reading the body", async () => {
    const repo = fakeRepo();
    const response = await postRequest({ getCaller: async () => null, repo })(post("{}"));
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: "Sign in first." });
    expect(repo.createDraft).not.toHaveBeenCalled();
  });

  it("answers 400 in the contract's Error shape for a body that is not JSON", async () => {
    const response = await postRequest({ getCaller: async () => organiser, repo: fakeRepo() })(post("{not json"));
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "Some fields need attention.", fields: { request: "Send the request as a JSON object with the event's details." } });
  });

  it("answers 201 with the saved draft, and 403 with the field for another club", async () => {
    const deps = { getCaller: async () => organiser, repo: fakeRepo() };
    const created = await postRequest(deps)(post(JSON.stringify(input)));
    expect(created.status).toBe(201);
    expect(await created.json()).toMatchObject({ id: "r-1", state: "draft" });
    const refused = await postRequest(deps)(post(JSON.stringify({ ...input, clubId: OTHER_CLUB })));
    expect(refused.status).toBe(403);
    expect((await refused.json()).fields).toEqual({ clubId: "Choose your own club." });
  });

  it("answers 401 to a list request without a signed-in caller", async () => {
    const response = await getRequests({ getCaller: async () => null, repo: fakeRepo() })(new Request("http://local/api/requests"));
    expect(response.status).toBe(401);
  });

  it("answers 403 to a list request from a role that is not an organiser", async () => {
    const response = await getRequests({ getCaller: async () => ({ userId: "u-3", role: "events_office" }), repo: fakeRepo() })(new Request("http://local/api/requests"));
    expect(response.status).toBe(403);
  });

  it("answers 400 with the field message for page=0", async () => {
    const response = await getRequests({ getCaller: async () => organiser, repo: fakeRepo() })(new Request("http://local/api/requests?page=0"));
    expect(response.status).toBe(400);
    expect((await response.json()).fields).toEqual({ page: "page must be a whole number from 1 to 10000." });
  });

  it("answers 400 with the field message for pageSize=51", async () => {
    const response = await getRequests({ getCaller: async () => organiser, repo: fakeRepo() })(new Request("http://local/api/requests?pageSize=51"));
    expect(response.status).toBe(400);
    expect((await response.json()).fields).toEqual({ pageSize: "pageSize must be a whole number from 1 to 50." });
  });

  it("refuses an unknown state filter instead of ignoring it (#52)", async () => {
    const response = await getRequests({ getCaller: async () => organiser, repo: fakeRepo() })(new Request("http://local/api/requests?state=pending"));
    expect(response.status).toBe(400);
    expect((await response.json()).fields.state).toMatch(/^state must be one of: draft, submitted/);
  });

  it("refuses a venueId filter that is not an ID (#52)", async () => {
    const response = await getRequests({ getCaller: async () => organiser, repo: fakeRepo() })(new Request("http://local/api/requests?venueId=hall-1"));
    expect(response.status).toBe(400);
    expect((await response.json()).fields).toEqual({ venueId: "venueId must be a venue's ID." });
  });

  it("passes the state and venue filters to the repository (#52)", async () => {
    const repo = fakeRepo();
    const venue = "0a2b4c6d-8e0f-4a1b-9c3d-5e7f9a1b3c5d";
    await getRequests({ getCaller: async () => organiser, repo })(new Request(`http://local/api/requests?state=approved&venueId=${venue}`));
    expect(repo.listForClub).toHaveBeenCalledWith(organiser.clubId, { page: 1, pageSize: 20 }, { state: "approved", venueId: venue });
  });

  it("hides an unexpected failure behind a 500 without internal details", async () => {
    const repo = fakeRepo({ listForClub: vi.fn(async () => { throw new Error("connection refused at 10.0.0.5"); }) });
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const response = await getRequests({ getCaller: async () => organiser, repo })(new Request("http://local/api/requests"));
    expect(response.status).toBe(500);
    expect(JSON.stringify(await response.json())).not.toContain("10.0.0.5");
    expect(error.mock.calls.flat().join(" ")).not.toContain("10.0.0.5");
    error.mockRestore();
  });
});
