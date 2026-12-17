import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { migrate } from "../../scripts/migrate.mjs";
import type { Caller } from "@/lib/auth/caller";
import { closePool, getPool } from "@/lib/db";
import { postRequest, postTransition } from "@/lib/requests/handlers";
import { sqlApprovalRepository, sqlClearanceRepository, sqlRequestRepository, sqlSubmissionRepository } from "@/lib/requests/repository";

// REQ-004 and REQ-027 against the real exclusion constraint (ADR-0004). Each test uses its own date.
describe.skipIf(!process.env.DATABASE_URL)("holding a venue at submission", () => {
  const clubs: { caller: Caller; clubId: string }[] = [];
  let hall: string;
  const TODAY = "2027-01-01";

  beforeAll(async () => {
    const pool = getPool();
    await migrate(pool);
    const tag = Math.random().toString(36).slice(2, 8);
    const dept = await pool.query<{ id: string }>("insert into department (code, name) values ('MECH', 'Mechanical') on conflict (code) do update set name = excluded.name returning id");
    for (const name of ["Quiz", "Dance"]) {
      const clubId = (await pool.query<{ id: string }>("insert into club (department_id, name) values ($1, $2) returning id", [dept.rows[0].id, `${name} ${tag}`])).rows[0].id;
      const userId = (await pool.query<{ id: string }>("insert into app_user (email, role, club_id) values ($1, 'organiser', $2) returning id", [`${name.toLowerCase()}.${tag}@netravati.example`, clubId])).rows[0].id;
      clubs.push({ clubId, caller: { userId, role: "organiser", clubId } });
    }
    hall = (await pool.query<{ id: string }>("insert into venue (name, kind, seats) values ($1, 'shared', 120) returning id", [`Seminar Hall ${tag}`])).rows[0].id;
  });

  afterAll(async () => {
    await closePool();
  });

  const submitNew = async (club: number, eventDate: string, startsAt: string, endsAt: string) => {
    const { caller, clubId } = clubs[club];
    const created = await postRequest({ getCaller: async () => caller, repo: sqlRequestRepository(getPool()) })(
      new Request("http://local/api/requests", {
        method: "POST",
        body: JSON.stringify({ clubId, venueId: hall, title: "Club event", description: "An evening event of the club with talks and a short performance for members.", eventDate, startsAt, endsAt, attendance: 50, outsideGuests: 0 }),
      }),
    );
    const id = (await created.json()).id as string;
    const response = await postTransition({ getCaller: async () => caller, repo: sqlSubmissionRepository(getPool()), approvals: sqlApprovalRepository(getPool()), clearance: sqlClearanceRepository(getPool()), today: () => TODAY })(
      new Request(`http://local/api/requests/${id}/transitions`, { method: "POST", body: JSON.stringify({ action: "submit" }) }),
      id,
    );
    return { id, response };
  };

  it("refuses a second club's overlapping booking, with the message on the start time", async () => {
    expect((await submitNew(0, "2027-02-01", "10:00", "12:00")).response.status).toBe(200);
    const second = await submitNew(1, "2027-02-01", "11:00", "13:00");
    expect(second.response.status).toBe(409);
    expect((await second.response.json()).fields.startsAt).toContain("30 minutes");
  });

  it("refuses an event starting 15 minutes after another ends, and accepts one 30 minutes after", async () => {
    expect((await submitNew(0, "2027-02-02", "10:00", "12:00")).response.status).toBe(200);
    expect((await submitNew(1, "2027-02-02", "12:15", "13:00")).response.status).toBe(409);
    expect((await submitNew(1, "2027-02-02", "12:30", "13:00")).response.status).toBe(200);
  });

  it("refuses an event ending 15 minutes before a held slot starts, and accepts one ending 30 minutes before", async () => {
    expect((await submitNew(0, "2027-02-07", "14:00", "16:00")).response.status).toBe(200);
    expect((await submitNew(1, "2027-02-07", "12:00", "13:45")).response.status).toBe(409);
    expect((await submitNew(1, "2027-02-07", "12:00", "13:30")).response.status).toBe(200);
  });

  it("stores the slot in India Standard Time, from the start to 30 minutes after the end", async () => {
    const { id } = await submitNew(0, "2027-02-06", "10:00", "12:00");
    const stored = await getPool().query<{ lower: Date; upper: Date }>("select lower(slot) as lower, upper(slot) as upper from event_request where id = $1", [id]);
    // 10:00 IST is 04:30 UTC; 12:00 IST plus 30 minutes is 12:30 IST, 07:00 UTC.
    expect(stored.rows[0].lower.toISOString()).toBe("2027-02-06T04:30:00.000Z");
    expect(stored.rows[0].upper.toISOString()).toBe("2027-02-06T07:00:00.000Z");
  });

  // One case per entry of the active-state list in 002_venue_slot.sql. The approval transitions do
  // not exist yet (sprint 2), so these set the state directly; the constraint is what is under test.
  const holdsWhen = async (state: string, eventDate: string) => {
    const first = await submitNew(0, eventDate, "10:00", "12:00");
    await getPool().query("update event_request set state = $2 where id = $1", [first.id, state]);
    return (await submitNew(1, eventDate, "10:00", "12:00")).response.status;
  };

  it.each([
    ["changes_requested", "2027-03-01"],
    ["department_approved", "2027-03-02"],
    ["security_cleared", "2027-03-03"],
    ["approved", "2027-03-04"],
  ])("keeps the venue held while the request is %s (active list entry)", async (state, date) => {
    expect(await holdsWhen(state, date)).toBe(409);
  });

  it.each([
    ["rejected", "2027-03-05"],
    ["cancelled", "2027-03-06"],
  ])("frees the venue once the request is %s (not in the active list)", async (state, date) => {
    expect(await holdsWhen(state, date)).toBe(200);
  });

  it("frees the slot at once when the holding request is cancelled", async () => {
    const first = await submitNew(0, "2027-02-03", "10:00", "12:00");
    await getPool().query("update event_request set state = 'cancelled' where id = $1", [first.id]);
    expect((await submitNew(1, "2027-02-03", "10:00", "12:00")).response.status).toBe(200);
  });

  it("lets exactly one of two clubs win when both submit the same slot at once (R-02)", async () => {
    const [a, b] = await Promise.all([submitNew(0, "2027-02-04", "15:00", "17:00"), submitNew(1, "2027-02-04", "15:00", "17:00")]);
    expect([a.response.status, b.response.status].sort()).toEqual([200, 409]);
    const held = await getPool().query("select count(*)::int as n from event_request where venue_id = $1 and event_date = '2027-02-04' and state = 'submitted'", [hall]);
    expect(held.rows[0].n).toBe(1);
  });

  it("does not hold the venue while a request is only a draft", async () => {
    const { caller, clubId } = clubs[0];
    await postRequest({ getCaller: async () => caller, repo: sqlRequestRepository(getPool()) })(
      new Request("http://local/api/requests", { method: "POST", body: JSON.stringify({ clubId, venueId: hall, title: "Draft only", description: "A draft that is never submitted, so it must not block another club's booking.", eventDate: "2027-02-05", startsAt: "10:00", endsAt: "12:00", attendance: 10, outsideGuests: 0 }) }),
    );
    expect((await submitNew(1, "2027-02-05", "10:00", "12:00")).response.status).toBe(200);
  });
});
