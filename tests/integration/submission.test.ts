import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { migrate } from "../../scripts/migrate.mjs";
import type { Caller } from "@/lib/auth/caller";
import { closePool, getPool } from "@/lib/db";
import { postRequest, postTransition } from "@/lib/requests/handlers";
import { sqlApprovalRepository, sqlClearanceRepository, sqlRequestRepository, sqlSubmissionRepository } from "@/lib/requests/repository";

describe.skipIf(!process.env.DATABASE_URL)("submitting against PostgreSQL", () => {
  let organiser: Caller;
  let clubId: string;
  let venueId: string;
  const TODAY = "2027-01-01";

  beforeAll(async () => {
    const pool = getPool();
    await migrate(pool);
    const tag = Math.random().toString(36).slice(2, 8);
    const dept = await pool.query<{ id: string }>("insert into department (code, name) values ('ECE', 'Electronics') on conflict (code) do update set name = excluded.name returning id");
    clubId = (await pool.query<{ id: string }>("insert into club (department_id, name) values ($1, $2) returning id", [dept.rows[0].id, `Drama ${tag}`])).rows[0].id;
    const user = await pool.query<{ id: string }>("insert into app_user (email, role, club_id) values ($1, 'organiser', $2) returning id", [`d.${tag}@netravati.example`, clubId]);
    organiser = { userId: user.rows[0].id, role: "organiser", clubId };
    venueId = (await pool.query<{ id: string }>("insert into venue (name, kind, seats) values ($1, 'department_classroom', 60) returning id", [`ECE room ${tag}`])).rows[0].id;
  });

  afterAll(async () => {
    await closePool();
  });

  const saveDraft = async (eventDate: string) => {
    const response = await postRequest({ getCaller: async () => organiser, repo: sqlRequestRepository(getPool()) })(
      new Request("http://local/api/requests", {
        method: "POST",
        body: JSON.stringify({ clubId, venueId, title: "Drama rehearsal", description: "Rehearsal of the annual play with the full cast and the stage crew present.", eventDate, startsAt: "17:00", endsAt: "19:00", attendance: 30, outsideGuests: 0 }),
      }),
    );
    return (await response.json()).id as string;
  };
  const submit = (id: string) =>
    postTransition({ getCaller: async () => organiser, repo: sqlSubmissionRepository(getPool()), approvals: sqlApprovalRepository(getPool()), clearance: sqlClearanceRepository(getPool()), today: () => TODAY })(
      new Request(`http://local/api/requests/${id}/transitions`, { method: "POST", body: JSON.stringify({ action: "submit" }) }),
      id,
    );

  it("submits a draft and records the change in its history", async () => {
    const id = await saveDraft("2027-01-10");
    const response = await submit(id);
    expect(response.status).toBe(200);
    const history = await getPool().query("select from_state, to_state from request_event where request_id = $1 order by id", [id]);
    expect(history.rows).toEqual([{ from_state: null, to_state: "draft" }, { from_state: "draft", to_state: "submitted" }]);
  });

  it("refuses a second submission of the same request", async () => {
    const id = await saveDraft("2027-01-11");
    expect((await submit(id)).status).toBe(200);
    expect((await submit(id)).status).toBe(409);
  });

  it("lets only one of two simultaneous submissions through", async () => {
    const id = await saveDraft("2027-01-12");
    const statuses = (await Promise.all([submit(id), submit(id)])).map((response) => response.status).sort();
    expect(statuses).toEqual([200, 409]);
    const rows = await getPool().query("select count(*)::int as n from request_event where request_id = $1 and to_state = 'submitted'", [id]);
    expect(rows.rows[0].n).toBe(1);
  });

  it("refuses a late request and leaves it a draft", async () => {
    const id = await saveDraft("2027-01-03");
    const response = await submit(id);
    expect(response.status).toBe(400);
    const state = await getPool().query("select state from event_request where id = $1", [id]);
    expect(state.rows[0].state).toBe("draft");
  });
});
