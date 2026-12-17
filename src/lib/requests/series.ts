import { z } from "zod";
import type { Caller } from "@/lib/auth/caller";
import { RequestError } from "@/lib/requests/errors";
import type { EventRequest } from "@/lib/requests/repository";
import { requestInputSchema, type FieldErrors, type RequestInput } from "@/lib/requests/rules";
import { noticeProblem } from "@/lib/requests/submission";

// CR-001 (REQ-029): the same venue and time every week for 2 to 8 weeks, as one series. The preview
// shows each week as free, taken or too late (the notice rule applies to every week, C3), so the
// organiser can skip weeks before the series is created.

export const SERIES_WEEKS_MIN = 2;
export const SERIES_WEEKS_MAX = 8;
const DAY_MS = 86_400_000;

export const seriesInputSchema = z
  .object({
    request: z.unknown(),
    weeks: z
      .number({ error: `Choose how many weeks, from ${SERIES_WEEKS_MIN} to ${SERIES_WEEKS_MAX}.` })
      .int(`Choose how many weeks, from ${SERIES_WEEKS_MIN} to ${SERIES_WEEKS_MAX}.`)
      .min(SERIES_WEEKS_MIN, `A series has at least ${SERIES_WEEKS_MIN} weeks.`)
      .max(SERIES_WEEKS_MAX, `A series has at most ${SERIES_WEEKS_MAX} weeks.`),
    skipWeeks: z.array(z.number().int().min(1).max(SERIES_WEEKS_MAX), { error: "List the weeks to skip by number." }).max(SERIES_WEEKS_MAX).default([]),
  })
  .strict();

export type WeekStatus = "free" | "taken" | "too_late";
export interface PreviewWeek { week: number; eventDate: string; status: WeekStatus; skipped: boolean }

export interface SeriesRepository {
  venueExists(venueId: string): Promise<boolean>;
  /** True when an active request already holds the venue at an overlapping time, gap included. */
  slotTaken(venueId: string, eventDate: string, startsAt: string, endsAt: string): Promise<boolean>;
  createSeries(caller: Caller, base: RequestInput, weeks: { week: number; eventDate: string }[], weeksTotal: number): Promise<EventRequest[]>;
}

/** The event date of each week: the first date and every 7 days after it, as calendar dates. */
export function weeklyDates(firstDate: string, weeks: number): string[] {
  const start = Date.parse(`${firstDate}T00:00:00Z`);
  return Array.from({ length: weeks }, (_, index) => new Date(start + index * 7 * DAY_MS).toISOString().slice(0, 10));
}

function parse(caller: Caller, raw: unknown) {
  if (caller.role !== "organiser" || !caller.clubId) throw new RequestError(403, "Only a club's organiser can book a series.");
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
  if (base.data.clubId !== caller.clubId) throw new RequestError(403, "You can book only for your own club.", { "request.clubId": "Choose your own club." });
  const skip = new Set(outer.data.skipWeeks.filter((week) => week <= outer.data.weeks));
  if (skip.size >= outer.data.weeks) throw new RequestError(400, "Some fields need attention.", { skipWeeks: "Keep at least one week." });
  return { base: base.data, weeks: outer.data.weeks, skip };
}

type ParsedSeries = ReturnType<typeof parse>;

export async function previewSeries(caller: Caller, raw: unknown, repo: SeriesRepository, today: string): Promise<PreviewWeek[]> {
  return previewParsed(parse(caller, raw), repo, today);
}

async function previewParsed({ base, weeks, skip }: ParsedSeries, repo: SeriesRepository, today: string): Promise<PreviewWeek[]> {
  if (!(await repo.venueExists(base.venueId))) throw new RequestError(400, "Some fields need attention.", { "request.venueId": "Choose a venue from the list." });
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
 * Create the weeks not skipped as drafts of one series. Every kept week must be free and on time now;
 * otherwise nothing is saved and the answer names the weeks to skip. The weeks hold their venue only
 * when they are submitted, like any request.
 */
export async function createSeries(caller: Caller, raw: unknown, repo: SeriesRepository, today: string): Promise<EventRequest[]> {
  const parsed = parse(caller, raw);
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
