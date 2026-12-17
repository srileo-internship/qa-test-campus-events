# Sprint 1 plan

Purpose: what this sprint commits to, against the hours available. Reviewed at gate G3.

## Sprint goal

An organiser can save a valid draft request and submit it, and the system refuses a late request and a second booking of the same venue at the same time. This delivers the core of the double-booking fix the client asked for first.

## Dates and capacity

Two weeks. About 40 hours a week, less 6 hours for reviews and standups: 74 hours available. Committed: 30 hours of stories (below), leaving room for review rework and the first migration's set-up.

## Committed stories

| Issue | Requirement | Story | Priority | Estimate (h) |
| ----- | ----------- | ----- | -------- | ------------ |
| #30 | REQ-026 | Field rules for every request, shared by form and server | must | 6 |
| #5 | REQ-002 | Save a draft request (first migration, repository, API) | must | 10 |
| #6 | REQ-003 | Submit a draft, refusing requests inside the notice period | must | 6 |
| #7 | REQ-004 | Hold the venue and time at submission, with the 30-minute gap (REQ-027) in the stored slot | must | 8 |

Not in this sprint: sign-in (REQ-001, #4). Until it lands, the API refuses every call without a signed-in caller (401), and the domain logic is tested with explicit callers. REQ-001 is the first story of sprint 2, because every role-based story after it needs it.

## Definition of done

Merged through a pull request that links its issue and was approved by the Tech Lead in the portal on the merged commit; pipeline green; unit tests for the rules and at least one refusal per story; integration tests for anything that touches the database; OpenAPI, data model and traceability updated in the same pull request; a changelog line.

## Risks and dependencies

- R-02 (double booking under concurrency) is the sprint's main technical risk: #7 adds the exclusion constraint and a concurrent test.
- #6 and #7 depend on #5's table and repository; #30's schema is used by all three.
- If time runs short, #7's concurrent test stays and the friendly clash message moves to sprint 2.
