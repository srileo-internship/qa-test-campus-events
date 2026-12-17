# CR-001 impact analysis: weekly series booking

Purpose: what the client's change touches, what it costs and what gives way. Written before any code. Reviewed at gate G4.

## The change

Ms Raghavan asked (change request session, 17 Dec 2026, issue #42): a club can ask for the same venue and time every week for up to 8 weeks as one request with one set of approvals. Weeks that clash with another booking or a blocked date are shown to the organiser before sending, and can be skipped. Answers to my clarifying questions:

- C1: if one week is later changed, only that week goes back for approval (her judgement; recorded as assumption A8).
- C2: a club can cancel a single week and keep the rest; a cancellation within 48 hours of that week's start counts as late for that week.
- C3: the notice period (7 days, or 14 with outside guests) applies to every week, not only the first.
- C4: a series counts as one request towards the limit of 5 waiting per club (assumption A9).
- C5: a week that falls inside a venue block added after approval must be flagged to the club, the estate office and the events office, not stay on the calendar as if it goes ahead (assumption A10).
- C6: needed before the fest, ahead of the estate office's next-day list.

## Affected requirements

| Requirement | Effect |
| ----------- | ------ |
| REQ-002 | A draft gains an optional number of weeks (1 to 8); 1 keeps today's behaviour |
| REQ-003 | The notice rule runs for every week of the series (C3) |
| REQ-004, REQ-027 | Each week holds its own slot under the existing exclusion constraint; a clash is reported per week |
| REQ-006, REQ-007, REQ-010 | One set of approvals covers every week of the series |
| REQ-012 | A change to one week resets approval for that week only (C1) |
| REQ-014 | Cancellation and the late-cancellation flag work per week (C2) |
| REQ-019 | A series counts once towards the club's limit (C4) |
| REQ-024 | A block added later flags the weeks it covers (C5) |
| QR-006 | Each week's history is kept like any request's |
| New REQ-029 | Series booking with a per-week clash preview (this change) |

## Affected design

- Tables: new `event_series` (id, club_id, created_by, weeks); `event_request` gains `series_id` (nullable) and `week_no`. Each week is an ordinary `event_request` row, so the exclusion constraint, history and state machine apply unchanged (data-model.md).
- Migration: `003_event_series.sql`, new, never an edit to 001 or 002.
- Endpoints: `POST /api/requests/series/preview` (which weeks are free, taken or blocked) and `POST /api/requests/series` (create the drafts for the weeks kept); approvals act on all weeks of a series (openapi.yaml).
- Domain: a pure `weeklyDates()` function and a preview that reuses the notice and clash rules; no rule is copied.
- Screens: the Request form gets a "Repeat weekly" option and a week list with skip boxes (ui.md), with the form in sprint 3.
- Tests: unit tests for the dates and the per-week notice; integration tests for a series where one week clashes.

## Estimate

| Part | Hours |
| ---- | ----- |
| Migration and repository | 4 |
| Week dates, preview and per-week rules | 5 |
| Create series endpoint and tests | 5 |
| Approvals covering every week (with REQ-006) | 3 |
| Documents (srs, data model, OpenAPI, traceability) | 2 |
| Total | 19 |

## Risks

| Risk | Response |
| ---- | -------- |
| A week is taken between the preview and the submission | The exclusion constraint still decides at submission; the response lists the weeks refused, and the organiser can skip them (no partial hidden failure) |
| Eight inserts make submission slower in fest week | One transaction for the series; the load test for QR-001 includes series submissions |
| Per-week changes (C1) and cancellations (C2) complicate the state machine | Each week is a normal request; only the approval of the whole series is shared. Per-week edit and cancel use the existing rules |
| Assumptions A8 to A10 are the client's judgement calls | Recorded in srs.md as assumptions, to confirm at the acceptance session |

## What moves out of the sprint

- REQ-022, the estate office's next-day list (5 h), as the client chose (C6).
- REQ-001, sign-in (8 h), moves to sprint 3 again. Until it lands, the API stays closed (401) and acceptance is shown through the tested API. This is the biggest cost of the change, and the client agreed the series is more important before the fest.
- Approving a series (3 h) is shared with REQ-006 rather than added as a separate story.

## Client's answer

Ms Raghavan agreed to the order (series and clash checks first, next-day list later) in the change request session (C6). The impact, including the sign-in delay, is to be confirmed with her at the acceptance session.

## Proposed after the client's answer (not yet agreed)

While building the first slice (#49), I propose to deliver CR-001 in two slices: in sprint 2, the preview and the creation of a series, each week an ordinary draft that can already be submitted and approved on its own; in sprint 3, submitting all weeks at once and one set of approvals for the series (#47). This changes the plan the client answered above, so it is a proposal: I will put it to Ms Raghavan at the acceptance session and record her answer here. Until she agrees, the agreed impact above stands.
