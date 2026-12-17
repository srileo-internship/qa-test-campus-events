# ADR-0006: Series data access stays in the request repository

## Status

Accepted, 17 Dec 2026

## Context

ADR-0005 says to write SQL in one repository module per aggregate. CR-001 (REQ-029) added a weekly series, and `sqlSeriesRepository` was placed in `src/lib/requests/repository.ts`, next to the request, approval and clearance data access. The G4 review asked for this placement to be decided on purpose, not left as an accident.

A series is not stored on its own: `event_series` holds only the club, the creator and the number of weeks, and every week is an ordinary `event_request` row (CR-001-impact.md, Affected design). Creating a series inserts request rows, maps them with the same `toRequest` and `COLUMNS`, uses the same transaction helper, and depends on the same exclusion-constraint translation (`VenueTaken`) and slot range (`slot.ts`) as a single request.

Alternatives considered:

- A separate `series-repository.ts` (what ADR-0005 implies): a smaller file, but it would import the row mapping, the columns, the transaction helper and the error translation from `repository.ts`, or copy them. Copying is what the G4 review warned against; importing makes the new module depend on the old one's internals.
- Keep it in `repository.ts` (chosen): one place for every query that writes `event_request` rows.
- Move the shared pieces (row mapping, transactions, error translation) into a third module and split everything by aggregate: the cleanest end state, but a larger change than the sprint can test well.

## Decision

`sqlSeriesRepository` stays in `src/lib/requests/repository.ts` because a series is a set of request rows, not a separate aggregate. Its interface (`SeriesRepository`) stays in `series.ts`, with the rules, so the domain does not depend on where the SQL lives. This narrows ADR-0005: the aggregate here is the event request, and a series is a way of creating several.

## Consequences

- + No shared internals are copied or exported only for one caller.
- + Every write to `event_request` is in one file, which makes the exclusion constraint's callers easy to review.
- − `repository.ts` is now 334 lines and holds four repositories; it is harder to read.
- Revisit when either is true: the file passes about 400 lines, or a series gets its own approval actions (#47). The split would then follow the third alternative, starting with the row mapping.
