import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { migrate } from "../../scripts/migrate.mjs";
import type { Caller } from "@/lib/auth/caller";
import { closePool, getPool } from "@/lib/db";
import { postRequest, postSeries, postTransition } from "@/lib/requests/handlers";
import { HOLDING_STATES, sqlApprovalRepository, sqlClearanceRepository, sqlRequestRepository, sqlSeriesRepository, sqlSubmissionRepository } from "@/lib/requests/repository";

describe.skipIf(!process.env.DATABASE_URL)("weekly series against PostgreSQL (CR-001)", () => {
  const callers: Caller[] = [];
  const clubs: string[] = [];
  let hall: string;
  const TODAY = "2027-01-01";

  beforeAll(async () => {
    const pool = getPool();
    await migrate(pool);
    const tag = Math.random().toString(36).slice(2, 8);
    const dept = (await pool.query<{ id: string }>("insert into department (code, name) values ('ECE', 'Electronics') on conflict (code) do update set name = excluded.name returning id")).rows[0].id;
    for (const name of ["Radio", "Chess"]) {
      const clubId = (await pool.query<{ id: string }>("insert into club (department_id, name) values ($1, $2) returning id", [dept, `${name} ${tag}`])).rows[0].id;
      const userId = (await pool.query<{ id: string }>("insert into app_user (email, role, club_id) values ($1, 'organiser', $2) returning id", [`${name.toLowerCase()}.${tag}@netravati.example`, clubId])).rows[0].id;
      clubs.push(clubId);
      callers.push({ userId, role: "organiser", clubId });
    }
    hall = (await pool.query<{ id: string }>("insert into venue (name, kind, seats) values ($1, 'shared', 120) returning id", [`Series hall ${tag}`])).rows[0].id;
  });

  afterAll(async () => {
    await closePool();
  });

  const base = (club: number, eventDate: string) => ({
    clubId: clubs[club], venueId: hall, title: "Weekly club meeting",
    description: "The club's weekly meeting with a short talk and planning for the coming events.",
    eventDate, startsAt: "17:00", endsAt: "18:30", attendance: 30, outsideGuests: 0,
  });
  const series = (mode: "preview" | "create", body: unknown) =>
    postSeries({ getCaller: async () => callers[0], repo: sqlSeriesRepository(getPool()), today: () => TODAY }, mode)(
      new Request("http://local/api/requests/series", { method: "POST", body: JSON.stringify(body) }),
    );
  const holdSlot = async (eventDate: string) => {
    const created = await postRequest({ getCaller: async () => callers[1], repo: sqlRequestRepository(getPool()) })(
      new Request("http://local/api/requests", { method: "POST", body: JSON.stringify(base(1, eventDate)) }),
    );
    const id = (await created.json()).id as string;
    await postTransition({ getCaller: async () => callers[1], repo: sqlSubmissionRepository(getPool()), approvals: sqlApprovalRepository(getPool()), clearance: sqlClearanceRepository(getPool()), today: () => TODAY })(
      new Request(`http://local/api/requests/${id}/transitions`, { method: "POST", body: JSON.stringify({ action: "submit" }) }),
      id,
    );
  };

  it("shows a week another club holds as taken in the preview", async () => {
    await holdSlot("2027-05-11");
    const preview = await (await series("preview", { request: base(0, "2027-05-04"), weeks: 3 })).json();
    expect(preview.weeks.map((week: { status: string }) => week.status)).toEqual(["free", "taken", "free"]);
  });

  it("uses the same holding states as the exclusion constraint", async () => {
    const definition = (await getPool().query<{ def: string }>("select pg_get_constraintdef(oid) as def from pg_constraint where conname = 'event_request_no_overlap'")).rows[0].def;
    const inConstraint = [...definition.matchAll(/'([a-z_]+)'::text/g)].map((match) => match[1]).sort();
    expect(inConstraint).toEqual([...HOLDING_STATES].sort());
  });

  it.each([...HOLDING_STATES.map((state, index) => [state, `2027-08-${String(3 + index * 7).padStart(2, "0")}`, "taken"]), ["draft", "2027-09-14", "free"], ["rejected", "2027-09-21", "free"]])(
    "shows a week held by a %s request as %s",
    async (state, date, expected) => {
      await holdSlot(date);
      await getPool().query("update event_request set state = $1 where club_id = $2 and event_date = $3", [state, clubs[1], date]);
      const preview = await (await series("preview", { request: base(0, date), weeks: 2 })).json();
      expect(preview.weeks[0].status).toBe(expected);
    },
  );

  it("creates the kept weeks as drafts of one series, numbered by week, each with a history row", async () => {
    const response = await series("create", { request: base(0, "2027-05-04"), weeks: 3, skipWeeks: [2] });
    expect(response.status).toBe(201);
    const ids = (await response.json()).items.map((item: { id: string }) => item.id);
    const rows = await getPool().query("select series_id, week_no, state, to_char(event_date, 'YYYY-MM-DD') as d from event_request where id = any($1) order by week_no", [ids]);
    expect(rows.rows.map((row) => [row.week_no, row.d, row.state])).toEqual([[1, "2027-05-04", "draft"], [3, "2027-05-18", "draft"]]);
    expect(new Set(rows.rows.map((row) => row.series_id)).size).toBe(1);
    const history = await getPool().query("select count(*)::int as n from request_event where request_id = any($1)", [ids]);
    expect(history.rows[0].n).toBe(2);
  });

  it("saves nothing when a kept week is taken", async () => {
    await holdSlot("2027-06-08");
    const before = (await getPool().query("select count(*)::int as n from event_series")).rows[0].n;
    expect((await series("create", { request: base(0, "2027-06-01"), weeks: 2 })).status).toBe(409);
    expect((await getPool().query("select count(*)::int as n from event_series")).rows[0].n).toBe(before);
    const drafts = await getPool().query("select count(*)::int as n from event_request where club_id = $1 and event_date in ('2027-06-01', '2027-06-08')", [clubs[0]]);
    expect(drafts.rows[0].n).toBe(0);
  });

  it("refuses a week number without a series, in the database", async () => {
    const created = await postRequest({ getCaller: async () => callers[0], repo: sqlRequestRepository(getPool()) })(
      new Request("http://local/api/requests", { method: "POST", body: JSON.stringify(base(0, "2027-07-06")) }),
    );
    const id = (await created.json()).id as string;
    await expect(getPool().query("update event_request set week_no = 2 where id = $1", [id])).rejects.toThrow(/check constraint/);
  });

  it("agrees with a real submission at the 30-minute gap, because both use one slot range", async () => {
    // Another club holds 17:00 to 18:30 on 2027-10-05. A week starting 18:45 is inside the gap,
    // one starting 19:00 is just outside it. The preview and the database must give the same answer.
    await holdSlot("2027-10-05");
    const at = (startsAt: string, endsAt: string) => ({ ...base(0, "2027-10-05"), startsAt, endsAt });
    const preview = async (startsAt: string, endsAt: string) =>
      (await (await series("preview", { request: at(startsAt, endsAt), weeks: 2 })).json()).weeks[0].status;
    const submit = async (startsAt: string, endsAt: string) => {
      const created = await postRequest({ getCaller: async () => callers[0], repo: sqlRequestRepository(getPool()) })(
        new Request("http://local/api/requests", { method: "POST", body: JSON.stringify(at(startsAt, endsAt)) }),
      );
      const id = (await created.json()).id as string;
      const response = await postTransition({ getCaller: async () => callers[0], repo: sqlSubmissionRepository(getPool()), approvals: sqlApprovalRepository(getPool()), clearance: sqlClearanceRepository(getPool()), today: () => TODAY })(
        new Request(`http://local/api/requests/${id}/transitions`, { method: "POST", body: JSON.stringify({ action: "submit" }) }),
        id,
      );
      return response.status;
    };
    expect(await preview("18:45", "19:30")).toBe("taken");
    expect(await submit("18:45", "19:30")).toBe(409);
    expect(await preview("19:00", "19:45")).toBe("free");
    expect(await submit("19:00", "19:45")).toBe(200);
  });
});
