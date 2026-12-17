// A request's slot (ADR-0004): from the start to the end plus the 30-minute gap, in India Standard
// Time, half-open. The stored slot (submission) and the preview's comparison (series) both build it
// here, so the preview can never call a week free that the database would then refuse.

export const VENUE_TIME_ZONE = "Asia/Kolkata";

// The only expressions a slot may be built from: the stored row's columns (submission) or the
// series preview's placeholders. The types prove that the two callers pass these and nothing else;
// they are erased at run time and a cast could get past them. What protects the query is that
// every value travels as a query parameter, never in this text.
type SlotDate = "event_date" | "$2::date";
type SlotStart = "starts_at" | "$3::time";
type SlotEnd = "ends_at" | "$4::time";
type SlotGap = "$3" | "$5";

/** The SQL expression for a slot, from columns or placeholders only. */
export function slotRangeSql(date: SlotDate, startsAt: SlotStart, endsAt: SlotEnd, gapMinutes: SlotGap): string {
  return (
    `tstzrange((${date} + ${startsAt}) at time zone '${VENUE_TIME_ZONE}', ` +
    `(${date} + ${endsAt} + make_interval(mins => ${gapMinutes})) at time zone '${VENUE_TIME_ZONE}', '[)')`
  );
}
