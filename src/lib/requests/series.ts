import { z } from "zod";
import type { Caller } from "@/lib/auth/caller";
import { RequestError } from "@/lib/requests/errors";
import type { EventRequest } from "@/lib/requests/repository";
import { requestInputSchema, type FieldErrors, type RequestInput } from "@/lib/requests/rules";
import { noticeProblem, seatProblem } from "@/lib/requests/submission";

// CR-001 (REQ-029): the same venue and time every week for 2 to 8 weeks, as one series. The preview
// shows each week as free, taken or too late (the notice rule applies to every week, C3), so the
// organiser can skip weeks before the series is created.

export const SERIES_WEEKS_MIN = 2;
export const SERIES_WEEKS_MAX = 8;
const DAY_MS = 86_400_000;

export const seriesInputSchema = z
  .object({
    request: z.record(z.string(), z.unknown(), { error: "Send the event's details as the request." }),
    weeks: z
      .number({ error: `Choose how many weeks, from ${SERIES_WEEKS_MIN} to ${SERIES_WEEKS_MAX}.` })
      .int(`Choose how many weeks, from ${SERIES_WEEKS_MIN} to ${SERIES_WEEKS_MAX}.`)
      .min(SERIES_WEEKS_MIN, `A series has at least ${SERIES_WEEKS_MIN} weeks.`)
      .max(SERIES_WEEKS_MAX, `A series has at most ${SERIES_WEEKS_MAX} weeks.`),
    skipWeeks: z
      .array(z.number({ error: "List the weeks to skip by number." }).int("List the weeks to skip by number.").min(1, "Week numbers start at 1.").max(SERIES_WEEKS_MAX, `Week numbers go up to ${SERIES_WEEKS_MAX}.`), {
        error: "List the weeks to skip by number.",
      })
      .max(SERIES_WEEKS_MAX, `Skip at most ${SERIES_WEEKS_MAX} weeks.`)
      .default([]),
  })
  .strict();

export type WeekStatus = "free" | "taken" | "too_late";
export interface PreviewWeek { week: number; eventDate: string; status: WeekStatus; skipped: boolean }

export interface SeriesRepository {
  /** True when an active request already holds the venue at an overlapping time, gap included. */
  slotTaken(venueId: string, eventDate: string, startsAt: string, endsAt: string): Promise<boolean>;
  /** The venue's seats, or null when the venue does not exist. */
  venueSeats(venueId: string): Promise<number | null>;
  createSeries(caller: Caller, base: RequestInput, weeks: { week: number; eventDate: string }[], weeksTotal: number): Promise<EventRequest[]>;
}

/** The event date of each week: the first date and every 7 days after it, as calendar dates. */
export function weeklyDates(firstDate: string, weeks: number): string[] {
  const start = Date.parse(`${firstDate}T00:00:00Z`);
  return Array.from({ length: weeks }, (_, index) => new Date(start + index * 7 * DAY_MS).toISOString().slice(0, 10));
}

function authorise(caller: Caller): string {
  if (caller.role !== "organiser" || !caller.clubId) throw new RequestError(403, "Only a club's organiser can book a series.");
  return caller.clubId;
}

/** Validate a series body: the series fields, then the request fields under "request.". */
function parseSeriesInput(clubId: string, raw: unknown) {
  const outer = seriesInputSchema.safeParse(raw);
  if (!outer.success) {
    const fields: FieldErrors = Object.create(null) as FieldErrors;
    for (const issue of outer.error.issues) {
      const key = issue.code === "unrecognized_keys" ? issue.keys[0] : String(issue.path[0] ?? "request");
      if (!Object.hasOwn(fields, key)) fields[key] = issue.code === "unrecognized_keys" ? `${key} cannot be set on a series.` : issue.message;
    }
    throw new RequestError(400, "Some fields need attention.", fields);
  }
  const base = requestInputSchema.safeParse(outer.data.request);
  if (!base.success) {
    const fields: FieldErrors = Object.create(null) as FieldErrors;
    for (const issue of base.error.issues) {
      const key = `request.${issue.path.join(".") || "request"}`;
      if (!Object.hasOwn(fields, key)) fields[key] = issue.message;
    }
    throw new RequestError(400, "Some fields need attention.", fields);
  }
  if (base.data.clubId !== clubId) throw new RequestError(403, "You can book only for your own club.", { "request.clubId": "Choose your own club." });
  const beyond = outer.data.skipWeeks.find((week) => week > outer.data.weeks);
  if (beyond !== undefined) throw new RequestError(400, "Some fields need attention.", { skipWeeks: `Week ${beyond} is not in a ${outer.data.weeks}-week series.` });
  const skip = new Set(outer.data.skipWeeks);
  // A repeated week is refused rather than merged (#56): it usually means a form sent the wrong list.
  if (skip.size < outer.data.skipWeeks.length) {
    const repeated = outer.data.skipWeeks.find((week, index) => outer.data.skipWeeks.indexOf(week) !== index);
    throw new RequestError(400, "Some fields need attention.", { skipWeeks: `Week ${repeated} is listed more than once.` });
  }
  if (skip.size >= outer.data.weeks) throw new RequestError(400, "Some fields need attention.", { skipWeeks: "Keep at least one week." });
  return { base: base.data, weeks: outer.data.weeks, skip };
}

type ParsedSeries = ReturnType<typeof parseSeriesInput>;

export async function previewSeries(caller: Caller, raw: unknown, repo: SeriesRepository, today: string): Promise<PreviewWeek[]> {
  return previewParsed(parseSeriesInput(authorise(caller), raw), repo, today);
}

async function previewParsed({ base, weeks, skip }: ParsedSeries, repo: SeriesRepository, today: string): Promise<PreviewWeek[]> {
  // The checks every week shares, as for a single request: the venue exists and seats the audience.
  const seatRefusal = seatProblem(await repo.venueSeats(base.venueId), base.attendance);
  if (seatRefusal) throw new RequestError(400, "Some fields need attention.", { [`request.${seatRefusal.field}`]: seatRefusal.message });
  return Promise.all(
    weeklyDates(base.eventDate, weeks).map(async (eventDate, index) => {
      const status: WeekStatus = noticeProblem(eventDate, base.outsideGuests, today)
        ? "too_late"
        : (await repo.slotTaken(base.venueId, eventDate, base.startsAt, base.endsAt))
          ? "taken"
          : "free";
      return { week: index + 1, eventDate, status, skipped: skip.has(index + 1) };
    }),
  );
}

/**
 * Create the weeks not skipped as drafts of one series. Every kept week must be free and on time at the
 * time of creation; otherwise nothing is saved and the answer names the weeks to skip. The weeks hold
 * their venue only when they are submitted, like any request, so the exclusion constraint decides then.
 */
export async function createSeries(caller: Caller, raw: unknown, repo: SeriesRepository, today: string): Promise<EventRequest[]> {
  const parsed = parseSeriesInput(authorise(caller), raw);
  const preview = await previewParsed(parsed, repo, today);
  const blocked = preview.filter((week) => !week.skipped && week.status !== "free");
  if (blocked.length) {
    throw new RequestError(409, "Some weeks are not available.", {
      skipWeeks: `Skip ${blocked.map((week) => `week ${week.week} (${week.eventDate}, ${week.status === "taken" ? "taken" : "too late"})`).join(", ")}, or change the time or venue.`,
    });
  }
  const kept = preview.filter((week) => !week.skipped).map(({ week, eventDate }) => ({ week, eventDate }));
  return repo.createSeries(caller, parsed.base, kept, parsed.weeks);
}
