import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { migrate } from "../../scripts/migrate.mjs";
import type { Caller } from "@/lib/auth/caller";
import { closePool, getPool } from "@/lib/db";
import { postRequest, postTransition } from "@/lib/requests/handlers";
import { sqlApprovalRepository, sqlClearanceRepository, sqlRequestRepository, sqlSubmissionRepository } from "@/lib/requests/repository";

describe.skipIf(!process.env.DATABASE_URL)("department approval against PostgreSQL (REQ-006)", () => {
  let organiser: Caller;
  let approver: Caller;
  let otherApprover: Caller;
  let security: Caller;
  let clubId: string;
  let classroom: string;
  let hall: string;

  beforeAll(async () => {
    const pool = getPool();
    await migrate(pool);
    const tag = Math.random().toString(36).slice(2, 8);
    const civil = (await pool.query<{ id: string }>("insert into department (code, name) values ('CIVIL', 'Civil') on conflict (code) do update set name = excluded.name returning id")).rows[0].id;
    const cse = (await pool.query<{ id: string }>("insert into department (code, name) values ('CSE', 'Computer Science') on conflict (code) do update set name = excluded.name returning id")).rows[0].id;
    clubId = (await pool.query<{ id: string }>("insert into club (department_id, name) values ($1, $2) returning id", [civil, `Surveying ${tag}`])).rows[0].id;
    const users = await pool.query<{ id: string }>(
      "insert into app_user (email, role, club_id, department_id) values ($1, 'organiser', $2, null), ($3, 'department_approver', null, $4), ($5, 'department_approver', null, $6) returning id",
      [`o.${tag}@netravati.example`, clubId, `hod.civil.${tag}@netravati.example`, civil, `hod.cse.${tag}@netravati.example`, cse],
    );
    organiser = { userId: users.rows[0].id, role: "organiser", clubId };
    approver = { userId: users.rows[1].id, role: "department_approver", departmentId: civil };
    otherApprover = { userId: users.rows[2].id, role: "department_approver", departmentId: cse };
    security = { userId: (await pool.query<{ id: string }>("insert into app_user (email, role) values ($1, 'security') returning id", [`security.${tag}@netravati.example`])).rows[0].id, role: "security" };
    classroom = (await pool.query<{ id: string }>("insert into venue (name, kind, department_id, seats) values ($1, 'department_classroom', $2, 60) returning id", [`CIVIL room ${tag}`, civil])).rows[0].id;
    hall = (await pool.query<{ id: string }>("insert into venue (name, kind, seats) values ($1, 'shared', 120) returning id", [`Hall ${tag}`])).rows[0].id;
  });

  afterAll(async () => {
    await closePool();
  });

  const pool = () => getPool();
  const transition = (caller: Caller, id: string, action: string, extra: Record<string, unknown> = {}) =>
    postTransition({ getCaller: async () => caller, repo: sqlSubmissionRepository(pool()), approvals: sqlApprovalRepository(pool()), clearance: sqlClearanceRepository(pool()), today: () => "2027-01-01" })(
      new Request(`http://local/api/requests/${id}/transitions`, { method: "POST", body: JSON.stringify({ action, ...extra }) }),
      id,
    );
  const submitted = async (venueId: string, eventDate: string, times: { startsAt?: string; endsAt?: string; outsideGuests?: number } = {}) => {
    const created = await postRequest({ getCaller: async () => organiser, repo: sqlRequestRepository(pool()) })(
      new Request("http://local/api/requests", { method: "POST", body: JSON.stringify({ clubId, venueId, title: "Survey camp briefing", description: "Briefing for the survey camp with the routes, the equipment list and the safety rules.", eventDate, startsAt: times.startsAt ?? "15:00", endsAt: times.endsAt ?? "17:00", attendance: 40, outsideGuests: times.outsideGuests ?? 0 }) }),
    );
    const id = (await created.json()).id as string;
    expect((await transition(organiser, id, "submit")).status).toBe(200);
    return id;
  };

  it("approves a classroom event outright and records the approver in the history", async () => {
    const id = await submitted(classroom, "2027-04-01");
    const response = await transition(approver, id, "approve");
    expect(response.status).toBe(200);
    expect((await response.json()).state).toBe("approved");
    const last = await pool().query("select from_state, to_state, actor_id from request_event where request_id = $1 order by id desc limit 1", [id]);
    expect(last.rows[0]).toEqual({ from_state: "submitted", to_state: "approved", actor_id: approver.userId });
  });

  it("leaves a shared-venue event waiting for the events office", async () => {
    const id = await submitted(hall, "2027-04-02");
    expect((await (await transition(approver, id, "approve")).json()).state).toBe("department_approved");
  });

  it("answers 404 to another department's approver and changes nothing", async () => {
    const id = await submitted(classroom, "2027-04-03");
    expect((await transition(otherApprover, id, "approve")).status).toBe(404);
    expect((await pool().query("select state from event_request where id = $1", [id])).rows[0].state).toBe("submitted");
  });

  it("sends another department's classroom on to the events office", async () => {
    const otherRoom = (await pool().query<{ id: string }>("insert into venue (name, kind, department_id, seats) values ($1, 'department_classroom', $2, 60) returning id", [`CSE room ${Math.random().toString(36).slice(2, 8)}`, otherApprover.departmentId])).rows[0].id;
    const id = await submitted(otherRoom, "2027-04-05");
    expect((await (await transition(approver, id, "approve")).json()).state).toBe("department_approved");
  });

  it("lets only one of two simultaneous approvals through, with one history row", async () => {
    const id = await submitted(classroom, "2027-04-06");
    const statuses = (await Promise.all([transition(approver, id, "approve"), transition(approver, id, "approve")])).map((r) => r.status).sort();
    expect(statuses).toEqual([200, 409]);
    const rows = await pool().query("select count(*)::int as n from request_event where request_id = $1 and from_state = 'submitted'", [id]);
    expect(rows.rows[0].n).toBe(1);
  });

  it("refuses a second approval of the same request", async () => {
    const id = await submitted(classroom, "2027-04-04");
    expect((await transition(approver, id, "approve")).status).toBe(200);
    expect((await transition(approver, id, "approve")).status).toBe(409);
  });

  it("sends a request back with the comment in the history, and the organiser's resubmission returns it to the department", async () => {
    const id = await submitted(classroom, "2027-04-07");
    const back = await transition(approver, id, "send_back", { comment: "Add the faculty coordinator's email." });
    expect((await back.json()).state).toBe("changes_requested");
    const history = await pool().query("select to_state, comment from request_event where request_id = $1 order by id desc limit 1", [id]);
    expect(history.rows[0]).toEqual({ to_state: "changes_requested", comment: "Add the faculty coordinator's email." });
    expect((await (await transition(organiser, id, "submit")).json()).state).toBe("submitted");
    expect((await (await transition(approver, id, "approve")).json()).state).toBe("approved");
  });

  it("does not let an organiser send their own request back", async () => {
    const id = await submitted(classroom, "2027-04-08");
    expect((await transition(organiser, id, "send_back", { comment: "Changing my mind" })).status).toBe(403);
  });

  it("holds a late event in its own classroom for security, then approves it when security clears it", async () => {
    const id = await submitted(classroom, "2027-04-09", { startsAt: "18:00", endsAt: "21:00" });
    expect((await (await transition(approver, id, "approve")).json()).state).toBe("department_approved");
    expect((await (await transition(security, id, "clear")).json()).state).toBe("approved");
  });

  it("sends a cleared shared-venue event on to the events office", async () => {
    const id = await submitted(hall, "2027-04-10", { outsideGuests: 2 });
    await transition(approver, id, "approve");
    expect((await (await transition(security, id, "clear")).json()).state).toBe("security_cleared");
  });

  it("refuses to clear an event that does not need security", async () => {
    const id = await submitted(hall, "2027-04-11");
    await transition(approver, id, "approve");
    expect((await transition(security, id, "clear")).status).toBe(409);
  });
});
