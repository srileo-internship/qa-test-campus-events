# Traceability

Purpose: every requirement traced to the design that satisfies it, the code that implements it and the test that proves it. Started at gate G2 and kept current until handover.

## Requirements to design, code and tests

| Requirement           | Planned sprint | Design                     | Code | Test |
| --------------------- | -------------- | -------------------------- | ---- | ---- |
| REQ-001 To sign in with my college email address | Sprint 1 | Auth.js Google, app_user, ADR-0003 | Planned: Sprint 1 | Unit and integration |
| REQ-002 To save a draft request with the event's details | Sprint 1 | POST /api/requests, event_request, Request form | Partial: API in src/lib/requests/drafts.ts, repository.ts, src/app/api/requests/route.ts; the Request form screen comes with sign-in (#4) in sprint 2 | tests/unit/drafts.test.ts, tests/integration/drafts.test.ts |
| REQ-003 To submit my draft for approval | Sprint 1 | POST /api/requests/{id}/transitions (submit), domain notice rule | src/lib/requests/submission.ts, src/app/api/requests/[id]/transitions/route.ts | tests/unit/submission.test.ts, tests/integration/submission.test.ts |
| REQ-004 My venue and time to be held as soon as I submit | Sprint 1 | event_request.slot exclusion constraint, ADR-0004 | db/migrations/002_venue_slot.sql, src/lib/requests/repository.ts (markSubmitted) | tests/integration/venue-hold.test.ts |
| REQ-005 Expected attendance to fit the venue | Sprint 1 | venue.seats, domain capacity rule | Partial: checked at submission in src/lib/requests/submission.ts; the form's message comes with the Request form (#4) | tests/unit/submission.test.ts |
| REQ-006 To approve or reject requests from my own department's clubs | Sprint 2 | transitions (approve), app_user.department_id | src/lib/requests/approval.ts, workflow.ts, sqlApprovalRepository | tests/unit/approval.test.ts, tests/integration/approval.test.ts |
| REQ-007 Requests that need my clearance to reach me before they can  | Sprint 2 | event_request.needs_security, transitions (clear) | src/lib/requests/clearance.ts, workflow.ts (needsSecurity, stateAfterSecurity) | tests/unit/clearance.test.ts, tests/integration/approval.test.ts |
| REQ-008 To clear a request with written conditions | Sprint 2 | event_request.security_conditions, Request detail | Planned: Sprint 2 | Unit and integration |
| REQ-009 Every request that needs my clearance to name a faculty coor | Sprint 2 | event_request.coordinator_email | Planned: Sprint 2 | Unit and integration |
| REQ-010 To give the final approval for events in shared venues | Sprint 2 | venue.kind, transitions (approve by events office) | Partial: stateAfterDepartment in src/lib/requests/workflow.ts sends shared venues on to the events office; the office's approval comes next | tests/unit/approval.test.ts |
| REQ-011 To fix a request that was sent back for changes and resubmit | Sprint 1 | transitions (send_back), request_event | Planned: Sprint 1 | Unit and integration |
| REQ-012 Earlier approvals to be cleared when the date, time or venue | Sprint 1 | PATCH /api/requests/{id}, domain change rule | Planned: Sprint 1; changed by CR-001 (C1: a change to one week resets only that week): pending #47 | Unit and integration |
| REQ-013 To reject a request with a reason | Sprint 2 | transitions (reject), POST /api/requests/{id}/copy | Planned: Sprint 2 | Unit and integration |
| REQ-014 To cancel my own request before the event starts | Sprint 1 | transitions (cancel), event_request.late_cancellation | Planned: Sprint 1; changed by CR-001 (C2: cancel and late cancellation per week): pending #47 | Unit and integration |
| REQ-015 To see a weekly calendar of approved events | Sprint 1 | GET /api/calendar, Calendar screen | Planned: Sprint 1 | Unit and integration |
| REQ-016 To see every waiting request grouped by the step it waits at | Sprint 1 | GET /api/approvals/waiting, Waiting list | Planned: Sprint 1 | Unit and integration |
| REQ-017 To fetch the approved events of the next 30 days without sig | Sprint 2 | GET /api/public/events | Planned: Sprint 2 | Unit and integration |
| REQ-018 To be told in the app and by email when my request changes s | Sprint 2 | notification, email adapter | Planned: Sprint 2 | Unit and integration |
| REQ-019 Each club to have at most 5 requests waiting at once | Sprint 2 | domain limit with a count in the same transaction | Planned: Sprint 2; changed by CR-001 (C4: a series counts once towards the limit): pending #47 | Unit and integration |
| REQ-020 To approve on a department's behalf when its approver has no | Sprint 2 | request_event.on_behalf_of_department, daily job | Planned: Sprint 2 | Unit and integration |
| REQ-021 To cancel an approved event with a reason | Sprint 2 | transitions (cancel by events office) | Planned: Sprint 2 | Unit and integration |
| REQ-022 A printable list each evening of the next day's approved eve | Sprint 2 | GET /api/estate/next-day, Next-day list | Planned: Sprint 2 | Unit and integration |
| REQ-023 To ask for equipment with my request | Sprint 2 | request_equipment, venue.stage_lighting | Planned: Sprint 2 | Unit and integration |
| REQ-024 To block a venue for a date range with a reason | Sprint 2 | POST /api/venues/{venueId}/blocks, venue_block | Planned: Sprint 2; changed by CR-001 (C5: a later block flags the weeks it covers): pending #47 | Unit and integration |
| REQ-025 To choose from the college's bookable venues with their capa | Sprint 2 | GET /api/venues, venue seed | Planned: Sprint 2 | Unit and integration |
| REQ-026 Every request's fields checked against the agreed limits | Sprint 1 | RequestInput schema, zod schema, event_request checks | src/lib/requests/rules.ts, used by src/lib/requests/drafts.ts | tests/unit/request-rules.test.ts, tests/unit/drafts.test.ts |
| REQ-027 At least 30 minutes between events in the same venue | Sprint 1 | event_request.slot (end plus 30 minutes), ADR-0004 | Partial: the 30-minute gap is in the stored slot (db/migrations/002_venue_slot.sql); the form's message comes with the Request form (#4) | tests/integration/venue-hold.test.ts |
| REQ-028 To send a request back with a comment asking for changes | Sprint 2 | transitions (send_back with comment), request_event.comment | Partial: department step in src/lib/requests/approval.ts (sendBackAsDepartment); security and events office steps come with their stories | tests/unit/approval.test.ts, tests/integration/approval.test.ts |
| REQ-029 Weekly series booking (CR-001) | Sprint 2 | event_series, POST /api/requests/series, POST /api/requests/series/preview | Partial (#49): preview and creation in src/lib/requests/series.ts, db/migrations/003_event_series.sql; submitting and approving a series together is #47, proposed for sprint 3 and not yet agreed with the client (CR-001-impact.md) | tests/unit/series.test.ts, tests/integration/series.test.ts |
| QR-001 Performance at peak | Sprint 1 and 2 | Calendar cache, slot index, ADR-0002 | Planned: Sprint 1 and 2 | See test-strategy.md, Quality requirements |
| QR-002 Volumes | Sprint 1 and 2 | Pagination on list endpoints | Planned: Sprint 1 and 2 | See test-strategy.md, Quality requirements |
| QR-003 Accessibility | Sprint 1 and 2 | ui.md Accessibility | Planned: Sprint 1 and 2 | See test-strategy.md, Quality requirements |
| QR-004 Phones | Sprint 1 and 2 | ui.md Responsive behaviour | Planned: Sprint 1 and 2 | See test-strategy.md, Quality requirements |
| QR-005 Form errors | Sprint 1 and 2 | Error schema, ui.md Validation and messages | Planned: Sprint 1 and 2 | See test-strategy.md, Quality requirements |
| QR-006 Audit history | Sprint 1 and 2 | request_event (append-only), retention job | Planned: Sprint 1 and 2 | See test-strategy.md, Quality requirements |

## Gaps

- Sprint 1 carries the must stories that the workflow depends on; sprint 2 carries the should stories and leaves about a quarter of its time for the change request the client will raise.
- If time runs short, cut in this order: REQ-022 (next-day list: the office can print the calendar), then email in REQ-018 (keep in-app notices), then REQ-020 (the office can chase approvers by phone).
- Open questions from phase 1 (QR-001's load shape, A1, A2, A7) are to be settled at the first phase 2 meeting with the client.
