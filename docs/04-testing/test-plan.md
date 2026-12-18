# Test plan

Purpose: the test cases that show each requirement works, mapped to requirement IDs. Reviewed at gate G5.

## Scope

This plan covers the release candidate at the end of sprint 2 plus the fixes made during testing: drafts, submission with the notice and seat rules, the venue hold, department approval, security clearance, sending back, and the first slice of the weekly series (CR-001). The levels, tools and environments are those of `docs/02-design/test-strategy.md`; this file lists the cases.

Not covered, because the features are not built (each is a defect or a deferred story, see the test report): sign-in (REQ-001, #51), clearance conditions (REQ-008), edits after approval (REQ-012), cancelling (REQ-014), the calendar (REQ-015), the waiting lists (REQ-016, #57), the 30-day feed (REQ-017), the events office's final approval (REQ-010, #58) and every screen. Should-have stories REQ-009, REQ-013 and REQ-018 to REQ-025 are not built and not planned for this release.

## Test cases

Levels: Unit (Vitest, no database), Integration (Vitest against PostgreSQL), E2E (Playwright against a production build with its database). Files are under `tests/`.

| ID     | Requirement      | Level       | Type     | Case | Expected result | Automated in |
| ------ | ---------------- | ----------- | -------- | ---- | --------------- | ------------ |
| TC-001 | REQ-001          | E2E         | Negative | An anonymous caller uses each request endpoint (list, save, transition, series preview, series) | 401 with `{ "error": "Sign in first." }`, nothing saved | e2e/api.spec.ts |
| TC-002 | REQ-001          | Manual      | Positive | A college address signs in and reaches its role's screens | Not runnable: sign-in is not built (#51) | none (defect #51) |
| TC-003 | REQ-002          | Unit        | Positive | An organiser saves a valid draft for their own club | Saved as `draft` | unit/drafts.test.ts |
| TC-004 | REQ-002          | Unit        | Negative | A draft for another club; a draft from a non-organiser; a draft for a venue that does not exist | 403, 403 and 400 on `venueId`; nothing saved | unit/drafts.test.ts |
| TC-005 | REQ-002          | Integration | Positive | Save a draft, then read it back | 201, the contract's shape, one history row with no `from_state` | integration/drafts.test.ts |
| TC-006 | REQ-002          | Integration | Negative | Another club lists its requests | The first club's drafts are not in it | integration/drafts.test.ts |
| TC-007 | REQ-002          | Integration | Boundary | Page through 3 requests 2 at a time; page 3 | No request repeated or lost; page 3 empty | integration/drafts.test.ts |
| TC-008 | REQ-002          | Unit        | Boundary | `page` = 0, 1.5, "", 1e2, 0x10, " 2", -1, 10001; `pageSize` = 0, 51, "" | 400 with the message on the parameter; page 10000 and size 50 accepted | unit/drafts.test.ts |
| TC-009 | REQ-002          | Unit, Integration | Negative | List filters: an unknown `state`, a `venueId` that is not an ID; then state alone, venue alone, both | 400 on the field; each filter returns only matching requests (#52) | unit/drafts.test.ts, integration/drafts.test.ts |
| TC-010 | REQ-007, REQ-014 | Integration | Positive | A draft ending 20:30, read back alone and in the list | `needsSecurity: true`, `lateCancellation: false` on every item (#53) | integration/drafts.test.ts |
| TC-011 | REQ-026          | Unit        | Boundary | Title of 5 and 100 characters, description of 50 and 1,000, times 07:00 and 22:00 | Accepted | unit/request-rules.test.ts |
| TC-012 | REQ-026          | Unit        | Negative | Title of 4 or 101, description of 49 or 1,001, a title of spaces | Refused, the message on that field only | unit/request-rules.test.ts |
| TC-013 | REQ-026          | Unit        | Boundary | Start 06:59, end 22:01, end equal to start | Refused on the start or end field, never blaming a valid one | unit/request-rules.test.ts |
| TC-014 | REQ-026          | Unit        | Negative | Attendance 0, negative guests, 2.5 people; a coordinator outside @netravati.example | Refused with plain messages | unit/request-rules.test.ts |
| TC-015 | REQ-026          | Unit        | Negative | Unknown fields (`state`, `toString`, `__proto__`, `equipment`) | Refused by name, so a client cannot set the state | unit/request-rules.test.ts, unit/contract.test.ts |
| TC-016 | REQ-026          | Integration | Negative | Insert rows that break the limits directly in SQL | The database's check constraints refuse them | integration/drafts.test.ts |
| TC-017 | REQ-026          | Unit        | Boundary | The contract's time pattern against the server rule at 06:59, 07:00, 22:00, 22:01, 22:59, 7:00, 24:00 | Contract and server agree on every value (#54) | unit/contract.test.ts |
| TC-018 | REQ-003          | Unit        | Boundary | Notice without guests: 6 and 7 days ahead | 6 refused with the message on `eventDate`, 7 accepted | unit/submission.test.ts |
| TC-019 | REQ-003          | Unit        | Boundary | Notice with an outside guest: 13 and 14 days | 13 refused, 14 accepted | unit/submission.test.ts |
| TC-020 | REQ-003          | Unit        | Negative | An event in the past; today read near midnight UTC | Refused; today is India Standard Time | unit/submission.test.ts |
| TC-021 | REQ-003          | Unit        | Negative | Submit another club's request; submit one that is already submitted; a non-organiser submits | 404 (existence not confirmed), 409, 403 | unit/submission.test.ts |
| TC-022 | REQ-003          | Integration | Positive | Submit a draft | `submitted`, with a history row | integration/submission.test.ts |
| TC-023 | REQ-003          | Integration | Negative | Two submissions of one request at the same moment | Exactly one succeeds | integration/submission.test.ts |
| TC-024 | REQ-004, REQ-027 | Integration | Negative | Seminar Hall held 10:00 to 12:00; another club submits 11:00 to 13:00 | 409, the message on `startsAt` | integration/venue-hold.test.ts |
| TC-025 | REQ-027          | Integration | Boundary | Another event starts 15 and 30 minutes after a held slot ends; ends 15 and 30 minutes before one starts | 15 refused, 30 accepted, both directions | integration/venue-hold.test.ts |
| TC-026 | REQ-004          | Integration | Positive | Each holding state keeps the venue; rejected and cancelled free it at once; a draft never holds it | As stated, per state | integration/venue-hold.test.ts |
| TC-027 | REQ-004          | Integration | Negative | Two clubs submit the same slot at the same moment (risk R-02) | Exactly one wins | integration/venue-hold.test.ts |
| TC-028 | REQ-004          | Integration | Positive | The stored slot's time zone and gap | Start to end plus 30 minutes, in India Standard Time | integration/venue-hold.test.ts |
| TC-029 | REQ-005          | Unit        | Boundary | 120 and 121 people in a 120-seat hall; a venue that no longer exists | 120 accepted; 121 refused with "This venue seats 120"; the missing venue refused, never "no limit" | unit/submission.test.ts |
| TC-030 | REQ-006          | Unit, Integration | Positive | The CSE approver approves a CSE club's event in its own classroom, no security needed | `approved`, approver in the history | unit/approval.test.ts, integration/approval.test.ts |
| TC-031 | REQ-006, REQ-010 | Integration | Positive | Approve a shared-venue event; approve an event in another department's classroom | Both wait for the events office (X1) | integration/approval.test.ts |
| TC-032 | REQ-006          | Integration | Negative | The CSE approver approves an ECE club's request | 404, nothing changes | integration/approval.test.ts |
| TC-033 | REQ-006          | Integration | Negative | Two approvals at the same moment; a second approval | One succeeds with one history row; the second is refused | integration/approval.test.ts |
| TC-034 | REQ-007          | Unit        | Boundary | Ending 20:00 and 20:01; 0 and 1 outside guest; 200 and 201 people | Security needed only for 20:01, 1 guest and 201 | unit/approval.test.ts, unit/clearance.test.ts |
| TC-035 | REQ-007          | Integration | Positive | A late event in the club's own classroom: department approves, then security clears | Waits for security, then `approved` | integration/approval.test.ts |
| TC-036 | REQ-007          | Unit, Integration | Negative | Security clears an event that does not need it, or one not yet past its department; another role clears | Refused | unit/clearance.test.ts, integration/approval.test.ts |
| TC-037 | REQ-028, REQ-011 | Integration | Positive | The approver sends back with a comment; the organiser resubmits | `changes_requested` with the comment in the history; back to the department | integration/approval.test.ts |
| TC-038 | REQ-028          | Unit        | Boundary | A blank comment, 1,000 and 1,001 characters, 1,000 emoji | Blank and 1,001 refused; 1,000 characters and 1,000 emoji accepted | unit/approval.test.ts |
| TC-039 | REQ-028          | Integration | Negative | An organiser sends their own request back | 403 | integration/approval.test.ts |
| TC-040 | REQ-029          | Unit        | Boundary | Weekly dates across month and year ends and the 2028 leap day | Every 7 days as calendar dates | unit/series.test.ts |
| TC-041 | REQ-029          | Unit        | Boundary | A series of 1 and 9 weeks; skip weeks 0, 9, a week beyond the series, a repeated week | All refused on their field (#56) | unit/series.test.ts |
| TC-042 | REQ-029, REQ-003 | Unit        | Boundary | Weeks 13 and 14 days away when guests come | 13 too late, 14 free, for each week | unit/series.test.ts |
| TC-043 | REQ-029          | Integration | Positive | Another club holds week 2 of 3 | The preview shows free, taken, free | integration/series.test.ts |
| TC-044 | REQ-029          | Integration | Boundary | The preview and a real submission 15 and 30 minutes after a held slot | Both say taken at 15 and free at 30 | integration/series.test.ts |
| TC-045 | REQ-029          | Integration | Negative | Save a series while a kept week is taken | Nothing saved at all | integration/series.test.ts |
| TC-046 | REQ-029          | Unit        | Negative | A series body that fails the schema, through the handler | 400 with exactly `{ error, fields }`, one message per field | unit/series.test.ts |
| TC-047 | REQ-029          | Manual      | Positive | Submit and approve a series together | Not runnable: not built (#47) | none |
| TC-051 | REQ-008          | Manual      | Positive | Security clears a request with the condition 'Must end by 21:30'; the organiser and the events office see it | Not runnable: not built (story #11) | none |
| TC-052 | REQ-012          | Manual      | Negative | Change the venue of an approved request; then change only its description | Venue change returns it to submitted with approvals cleared and the history kept; the description change keeps it approved. Not runnable: no edit endpoint (story #15) | none |
| TC-053 | REQ-014          | Manual      | Boundary | Cancel an event 3 days ahead, one 30 hours ahead, and one that has started | Cancelled and the venue freed; cancelled and marked late; refused. Not runnable: not built (story #17) | none |
| TC-054 | REQ-015          | Manual      | Negative | Another club's organiser opens next week's calendar; a pending request is opened by its address | Only approved events with title, club, venue and time; the pending one absent and refused. Not runnable: not built (story #18) | none |
| TC-055 | REQ-016          | Manual      | Positive | The events office opens the waiting list | Grouped by the step each request waits at, oldest first, with how long each has waited. Not runnable: not built (#57, story #19) | none |
| TC-056 | REQ-017          | Manual      | Negative | Without signing in, fetch the next 30 days of events | Approved events with title, club, venue, date and time; a pending request absent. Not runnable: not built (story #20) | none |
| TC-048 | QR (security)    | E2E         | Negative | An unknown address | 404 without stack frames | e2e/api.spec.ts |
| TC-049 | QR (operations)  | Unit, E2E   | Positive | `/health` | 200, `status: ok`, the commit, never cached | unit/health.test.ts, e2e/api.spec.ts |
| TC-050 | QR (accessibility) | E2E, Manual | Positive | The first Tab reaches the skip link; Enter moves to the main content; the page has an icon | As stated (#69) | e2e/smoke.spec.ts; manual checks in accessibility-performance.md |

## Test data

Synthetic only, created by each test: departments, clubs, users with `@netravati.example` addresses and venues with a random suffix, so test files never collide and need no clean-up between runs. Integration tests call `migrate()` first, so they start from the current schema on an empty or reused database. No real names or addresses are used.

## Environments

- Laptop: Node from `.nvmrc`, PostgreSQL 18 in Docker, `DATABASE_URL` set for integration tests.
- Pipeline: every pull request and every push to main runs lint, type check, unit and integration tests with coverage (PostgreSQL service), the build, the dependency audit, the secret scan, and the end-to-end tests against a production build with its own PostgreSQL (`.github/workflows/ci.yml`, `e2e.yml`).
- Live: not yet deployed; deployment is G6.

The commit under test is the head of this pull request; the test report gives the exact commit and pipeline runs.

## Entry and exit criteria

Entry: the build passes and every story in the plan is merged.

Exit, to recommend release: every case above that can run passes; no open critical defect; no open major defect without the client's written agreement to defer it; line coverage of `src/` at least 70 percent; the dependency audit and secret scan clean. This release does not meet the exit criteria: sign-in (#51) is an open critical defect. See the test report's recommendation.
