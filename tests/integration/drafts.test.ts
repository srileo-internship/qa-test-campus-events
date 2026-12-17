import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { migrate } from "../../scripts/migrate.mjs";
import type { Caller } from "@/lib/auth/caller";
import { closePool, getPool } from "@/lib/db";
import { getRequests, postRequest } from "@/lib/requests/handlers";
import { sqlRequestRepository } from "@/lib/requests/repository";

// Needs DATABASE_URL (the pipeline's PostgreSQL service, or a local container). Synthetic data only.
describe.skipIf(!process.env.DATABASE_URL)("saving and listing drafts against PostgreSQL", () => {
  let clubA: Caller;
  let clubB: Caller;
  let venueId: string;
  let clubAId: string;

  beforeAll(async () => {
    const pool = getPool();
    await migrate(pool);
    const tag = Math.random().toString(36).slice(2, 8);
    const dept = await pool.query<{ id: string }>("insert into department (code, name) values ('CSE', 'Computer Science') on conflict (code) do update set name = excluded.name returning id");
    const clubs = await pool.query<{ id: string }>("insert into club (department_id, name) values ($1, $2), ($1, $3) returning id", [dept.rows[0].id, `Robotics ${tag}`, `Music ${tag}`]);
    clubAId = clubs.rows[0].id;
    const users = await pool.query<{ id: string }>(
      "insert into app_user (email, role, club_id) values ($1, 'organiser', $2), ($3, 'organiser', $4) returning id",
      [`a.${tag}@netravati.example`, clubs.rows[0].id, `b.${tag}@netravati.example`, clubs.rows[1].id],
    );
    clubA = { userId: users.rows[0].id, role: "organiser", clubId: clubs.rows[0].id };
    clubB = { userId: users.rows[1].id, role: "organiser", clubId: clubs.rows[1].id };
    const venue = await pool.query<{ id: string }>("insert into venue (name, kind, seats) values ($1, 'shared', 120) returning id", [`Seminar Hall ${tag}`]);
    venueId = venue.rows[0].id;
  });

  afterAll(async () => {
    await closePool();
  });

  const draft = (title: string) => ({
    clubId: clubAId,
    venueId,
    title,
    description: "Monthly meeting of the robotics club to plan the line-follower contest entries.",
    eventDate: "2027-01-20",
    startsAt: "16:00",
    endsAt: "18:00",
    attendance: 40,
    outsideGuests: 0,
  });
  const post = (caller: Caller, body: unknown) =>
    postRequest({ getCaller: async () => caller, repo: sqlRequestRepository(getPool()) })(
      new Request("http://local/api/requests", { method: "POST", body: JSON.stringify(body) }),
    );
  const list = (caller: Caller, query: string) =>
    getRequests({ getCaller: async () => caller, repo: sqlRequestRepository(getPool()) })(new Request(`http://local/api/requests?${query}`));

  it("stores a draft with its history row and returns it as the contract says", async () => {
    const response = await post(clubA, draft("Line follower kick-off"));
    expect(response.status).toBe(201);
    const saved = await response.json();
    expect(saved).toMatchObject({ state: "draft", title: "Line follower kick-off", startsAt: "16:00", eventDate: "2027-01-20" });
    const history = await getPool().query("select from_state, to_state, actor_id from request_event where request_id = $1", [saved.id]);
    expect(history.rows).toEqual([{ from_state: null, to_state: "draft", actor_id: clubA.userId }]);
  });

  it("pages the club's own requests and shows another club none of them", async () => {
    await post(clubA, draft("Second meeting"));
    await post(clubA, draft("Third meeting"));
    const firstPage = await (await list(clubA, "page=1&pageSize=2")).json();
    expect(firstPage.items).toHaveLength(2);
    expect(firstPage.total).toBeGreaterThanOrEqual(3);
    const other = await (await list(clubB, "")).json();
    expect(other.items.map((item: { clubId: string }) => item.clubId)).not.toContain(clubAId);
  });

  it("lets the database refuse what the schema refuses, as a second line of defence", async () => {
    await expect(
      getPool().query("insert into event_request (club_id, venue_id, title, description, event_date, starts_at, ends_at, attendance, outside_guests, created_by) values ($1, $2, 'Shrt', $3, '2027-01-20', '16:00', '18:00', 1, 0, $4)", [
        clubAId,
        venueId,
        "d".repeat(50),
        clubA.userId,
      ]),
    ).rejects.toThrow(/check constraint/);
  });
});
