import type { Pool, PoolClient, QueryResult } from "pg";
import type { Caller } from "@/lib/auth/caller";
import { VENUE_GAP_MINUTES, type RequestInput } from "@/lib/requests/rules";
import type { SeriesRepository } from "@/lib/requests/series";
import { needsSecurity, type VenueKind, type VenueOwnership } from "@/lib/requests/workflow";

// All SQL for event requests (ADR-0005): parameterised queries only, one transaction per command.

/** Every state, in workflow order (srs.md, Workflow states); the database check lists the same. */
export const REQUEST_STATES = [
  "draft",
  "submitted",
  "department_approved",
  "security_cleared",
  "approved",
  "changes_requested",
  "rejected",
  "cancelled",
] as const;

export type RequestState = (typeof REQUEST_STATES)[number];

export interface EventRequest extends RequestInput {
  id: string;
  state: RequestState;
  /** Derived from the request with the X2 rule (workflow.ts), so it can never disagree with routing. */
  needsSecurity: boolean;
  /**
   * Always false in this release: cancelling (REQ-014) is not built (#58 and the sprint 3 plan), so
   * no request can be cancelled late. The column arrives with cancellation.
   */
  lateCancellation: boolean;
}

/** Optional filters on a club's list (openapi.yaml, listRequests). */
export interface ListFilter {
  state?: RequestState;
  venueId?: string;
}

interface Row {
  id: string;
  club_id: string;
  venue_id: string;
  title: string;
  description: string;
  event_date: string;
  starts_at: string;
  ends_at: string;
  attendance: number;
  outside_guests: number;
  coordinator_email: string | null;
  state: RequestState;
}

const COLUMNS = `id, club_id, venue_id, title, description, to_char(event_date, 'YYYY-MM-DD') as event_date,
  to_char(starts_at, 'HH24:MI') as starts_at, to_char(ends_at, 'HH24:MI') as ends_at, attendance, outside_guests,
  coordinator_email, state`;

/** COLUMNS for queries that join event_request as r with other tables, written out so no name is ambiguous. */
const JOINED_COLUMNS = `r.id, r.club_id, r.venue_id, r.title, r.description, to_char(r.event_date, 'YYYY-MM-DD') as event_date,
  to_char(r.starts_at, 'HH24:MI') as starts_at, to_char(r.ends_at, 'HH24:MI') as ends_at, r.attendance, r.outside_guests,
  r.coordinator_email, r.state`;

export function toRequest(row: Row): EventRequest {
  return {
    id: row.id,
    clubId: row.club_id,
    venueId: row.venue_id,
    title: row.title,
    description: row.description,
    eventDate: row.event_date,
    startsAt: row.starts_at,
    endsAt: row.ends_at,
    attendance: row.attendance,
    outsideGuests: row.outside_guests,
    ...(row.coordinator_email ? { coordinatorEmail: row.coordinator_email } : {}),
    state: row.state,
    needsSecurity: needsSecurity({ endsAt: row.ends_at, outsideGuests: row.outside_guests, attendance: row.attendance }),
    lateCancellation: false,
  };
}

export interface SubmissionRepository {
  findForClub(clubId: string, requestId: string): Promise<EventRequest | null>;
  venueSeats(venueId: string): Promise<number | null>;
  /** Move the request from `fromState` to submitted, with its history row; throws StateChanged if it moved meanwhile. */
  markSubmitted(caller: Caller, requestId: string, fromState: RequestState): Promise<EventRequest>;
}

/** Move a request from `from` to `to` with its history row; throws StateChanged if it moved meanwhile. */
export type MoveState = (caller: Caller, requestId: string, from: RequestState, to: RequestState, comment?: string) => Promise<EventRequest>;

export interface ApprovalRepository {
  /** The request with its venue's ownership, if its club belongs to the department; null otherwise. */
  findForDepartment(departmentId: string, requestId: string): Promise<{ request: EventRequest; venue: VenueOwnership } | null>;
  moveState: MoveState;
}

export interface ClearanceRepository {
  /** The request with its venue's ownership and its club's department; null if it does not exist. */
  findWithVenue(requestId: string): Promise<{ request: EventRequest; venue: VenueOwnership; clubDepartmentId: string } | null>;
  moveState: MoveState;
}

export interface RequestRepository {
  venueExists(venueId: string): Promise<boolean>;
  createDraft(caller: Caller, input: RequestInput): Promise<EventRequest>;
  listForClub(clubId: string, page: { page: number; pageSize: number }, filter?: ListFilter): Promise<{ items: EventRequest[]; total: number }>;
}

async function inTransaction<T>(pool: Pool, work: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query("begin");
    const result = await work(client);
    await client.query("commit");
    return result;
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }
}

const EXCLUSION_VIOLATION = "23P01";

/**
 * The states in which a request holds its venue. The exclusion constraint event_request_no_overlap
 * (db/migrations/002_venue_slot.sql) lists the same states; tests/integration/series.test.ts checks
 * that the two agree, so the preview can never disagree with the submission check.
 */
export const HOLDING_STATES: readonly RequestState[] = ["submitted", "department_approved", "security_cleared", "approved", "changes_requested"];
const NO_OVERLAP = "event_request_no_overlap";

export function sqlSubmissionRepository(pool: Pool): SubmissionRepository {
  return {
    async findForClub(clubId, requestId) {
      const result = await pool.query<Row>(`select ${COLUMNS} from event_request where id = $1 and club_id = $2`, [requestId, clubId]);
      return result.rows[0] ? toRequest(result.rows[0]) : null;
    },

    async venueSeats(venueId) {
      const result = await pool.query<{ seats: number }>("select seats from venue where id = $1", [venueId]);
      return result.rows[0]?.seats ?? null;
    },

    markSubmitted(caller, requestId, fromState) {
      return inTransaction(pool, async (client) => {
        // The slot: start to end plus the gap, as a range in India Standard Time (ADR-0004).
        let updated: QueryResult<Row>;
        try {
          updated = await client.query<Row>(
            `update event_request
                set state = 'submitted', updated_at = now(),
                    slot = tstzrange((event_date + starts_at) at time zone 'Asia/Kolkata',
                                     (event_date + ends_at + make_interval(mins => $3)) at time zone 'Asia/Kolkata', '[)')
              where id = $1 and state = $2 returning ${COLUMNS}`,
            [requestId, fromState, VENUE_GAP_MINUTES],
          );
        } catch (error) {
          const { code, constraint } = error as { code?: string; constraint?: string };
          if (code === EXCLUSION_VIOLATION && constraint === NO_OVERLAP) throw new VenueTaken();
          throw error;
        }
        if (!updated.rows[0]) throw new StateChanged();
        await client.query("insert into request_event (request_id, actor_id, from_state, to_state) values ($1, $2, $3, 'submitted')", [
          requestId,
          caller.userId,
          fromState,
        ]);
        return toRequest(updated.rows[0]);
      });
    },
  };
}


/** The venue is already held at an overlapping time, gap included (REQ-004, REQ-027). */
export class VenueTaken extends Error {
  constructor() {
    super("The venue is taken at that time.");
    this.name = "VenueTaken";
  }
}

/** Another change reached the request between reading and writing it. */
export class StateChanged extends Error {
  constructor() {
    super("The request changed while it was being submitted.");
    this.name = "StateChanged";
  }
}

export function sqlRequestRepository(pool: Pool): RequestRepository {
  return {
    async venueExists(venueId) {
      const result = await pool.query("select 1 from venue where id = $1", [venueId]);
      return (result.rowCount ?? 0) > 0;
    },

    createDraft(caller, input) {
      return inTransaction(pool, async (client) => {
        const inserted = await client.query<Row>(
          `insert into event_request (club_id, venue_id, title, description, event_date, starts_at, ends_at,
             attendance, outside_guests, coordinator_email, created_by)
           values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
           returning ${COLUMNS}`,
          [input.clubId, input.venueId, input.title, input.description, input.eventDate, input.startsAt, input.endsAt,
            input.attendance, input.outsideGuests, input.coordinatorEmail ?? null, caller.userId],
        );
        const request = toRequest(inserted.rows[0]);
        await client.query("insert into request_event (request_id, actor_id, from_state, to_state) values ($1, $2, null, 'draft')", [
          request.id,
          caller.userId,
        ]);
        return request;
      });
    },

    async listForClub(clubId, { page, pageSize }, filter = {}) {
      // A missing filter is passed as null, so one parameterised query serves every combination.
      const where = "club_id = $1 and ($2::text is null or state = $2) and ($3::uuid is null or venue_id = $3)";
      const params = [clubId, filter.state ?? null, filter.venueId ?? null];
      const [items, count] = await Promise.all([
        pool.query<Row>(`select ${COLUMNS} from event_request where ${where} order by created_at desc, id limit $4 offset $5`, [
          ...params,
          pageSize,
          (page - 1) * pageSize,
        ]),
        pool.query<{ total: number }>(`select count(*)::int as total from event_request where ${where}`, params),
      ]);
      return { items: items.rows.map(toRequest), total: count.rows[0].total };
    },
  };
}

/** One state change with its history row, refused with StateChanged if the request moved meanwhile. */
function moveStateWith(pool: Pool): MoveState {
  return (caller, requestId, from, to, comment) =>
    inTransaction(pool, async (client) => {
      const updated = await client.query<Row>(
        `update event_request set state = $3, updated_at = now() where id = $1 and state = $2 returning ${COLUMNS}`,
        [requestId, from, to],
      );
      if (!updated.rows[0]) throw new StateChanged();
      await client.query("insert into request_event (request_id, actor_id, from_state, to_state, comment) values ($1, $2, $3, $4, $5)", [
        requestId,
        caller.userId,
        from,
        to,
        comment ?? null,
      ]);
      return toRequest(updated.rows[0]);
    });
}

export function sqlClearanceRepository(pool: Pool): ClearanceRepository {
  return {
    async findWithVenue(requestId) {
      const result = await pool.query<Row & { venue_kind: VenueKind; venue_department_id: string | null; club_department_id: string }>(
        `select ${JOINED_COLUMNS}, v.kind as venue_kind, v.department_id as venue_department_id, c.department_id as club_department_id
           from event_request r join club c on c.id = r.club_id join venue v on v.id = r.venue_id
          where r.id = $1`,
        [requestId],
      );
      const row = result.rows[0];
      return row ? { request: toRequest(row), venue: { kind: row.venue_kind, departmentId: row.venue_department_id }, clubDepartmentId: row.club_department_id } : null;
    },
    moveState: moveStateWith(pool),
  };
}

export function sqlApprovalRepository(pool: Pool): ApprovalRepository {
  return {
    async findForDepartment(departmentId, requestId) {
      const result = await pool.query<Row & { venue_kind: VenueKind; venue_department_id: string | null }>(
        `select ${JOINED_COLUMNS}, v.kind as venue_kind, v.department_id as venue_department_id
           from event_request r join club c on c.id = r.club_id join venue v on v.id = r.venue_id
          where r.id = $1 and c.department_id = $2`,
        [requestId, departmentId],
      );
      const row = result.rows[0];
      return row ? { request: toRequest(row), venue: { kind: row.venue_kind, departmentId: row.venue_department_id } } : null;
    },

    moveState: moveStateWith(pool),
  };
}

export function sqlSeriesRepository(pool: Pool): SeriesRepository {
  return {
    venueSeats: (venueId) => sqlSubmissionRepository(pool).venueSeats(venueId),

    async slotTaken(venueId, eventDate, startsAt, endsAt) {
      // The same range the submission stores (ADR-0004), compared with the active requests' slots.
      const result = await pool.query(
        `select 1 from event_request
          where venue_id = $1
            and state = any($6::text[])
            and slot && tstzrange(($2::date + $3::time) at time zone 'Asia/Kolkata',
                                  ($2::date + $4::time + make_interval(mins => $5)) at time zone 'Asia/Kolkata', '[)')
          limit 1`,
        [venueId, eventDate, startsAt, endsAt, VENUE_GAP_MINUTES, HOLDING_STATES],
      );
      return (result.rowCount ?? 0) > 0;
    },

    createSeries(caller, base, weeks, weeksTotal) {
      return inTransaction(pool, async (client) => {
        const series = await client.query<{ id: string }>("insert into event_series (club_id, created_by, weeks) values ($1, $2, $3) returning id", [
          base.clubId,
          caller.userId,
          weeksTotal,
        ]);
        const created: EventRequest[] = [];
        for (const { week, eventDate } of weeks) {
          const inserted = await client.query<Row>(
            `insert into event_request (club_id, venue_id, title, description, event_date, starts_at, ends_at, attendance, outside_guests,
               coordinator_email, created_by, series_id, week_no)
             values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13) returning ${COLUMNS}`,
            [base.clubId, base.venueId, base.title, base.description, eventDate, base.startsAt, base.endsAt, base.attendance, base.outsideGuests,
              base.coordinatorEmail ?? null, caller.userId, series.rows[0].id, week],
          );
          const request = toRequest(inserted.rows[0]);
          await client.query("insert into request_event (request_id, actor_id, from_state, to_state) values ($1, $2, null, 'draft')", [request.id, caller.userId]);
          created.push(request);
        }
        return created;
      });
    },
  };
}
