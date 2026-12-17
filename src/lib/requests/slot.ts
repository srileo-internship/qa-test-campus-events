// A request's slot (ADR-0004): from the start to the end plus the 30-minute gap, in India Standard
// Time, half-open. The stored slot (submission) and the preview's comparison (series) both build it
// here, so the preview can never call a week free that the database would then refuse.

export const VENUE_TIME_ZONE = "Asia/Kolkata";

/**
 * The SQL expression for a slot. Each argument is an SQL expression written in this codebase (a
 * column name or a `$n` placeholder), never a value from a request: values always travel as
 * query parameters.
 */
export function slotRangeSql(date: string, startsAt: string, endsAt: string, gapMinutes: string): string {
  return (
    `tstzrange((${date} + ${startsAt}) at time zone '${VENUE_TIME_ZONE}', ` +
    `(${date} + ${endsAt} + make_interval(mins => ${gapMinutes})) at time zone '${VENUE_TIME_ZONE}', '[)')`
  );
}
