# Sprint 2 plan

Purpose: what this sprint commits to, against the hours available. Reviewed at gate G4.

## Sprint goal

Approvers can act on submitted requests (department approval, send back with a comment, the security clearance rule), and a club can book a weekly series with clashes shown before sending, as the client asked in CR-001.

## Dates and capacity

Two weeks, about 74 hours after reviews and standups. Committed: 32 hours of stories plus the change request's 19, with the review time sprint 1 showed is needed (sprint 1 took 36 hours against 30 estimated).

## Committed stories

| Issue | Requirement | Story | Priority | Estimate (h) |
| ----- | ----------- | ----- | -------- | ------------ |
| #9 | REQ-006 | A department approver approves their own department's requests (with the transition schema from the sprint 1 review) | must | 7 |
| #33 | REQ-028 | An approver sends a request back with a comment | must | 5 |
| #10 | REQ-007 | Requests that need security clearance wait for it; security clears them | must | 6 |
| #42 | CR-001 (REQ-029) | Weekly series booking with a per-week clash preview | must (change request) | 19 |
| | | Carried over: list filters by state and venue (gap found at G3) | | 3 |

Moved out to make room for CR-001 (see CR-001-impact.md): REQ-001 sign-in and REQ-022 the next-day list.

## Definition of done

As sprint 1: one pull request per story, linked to its issue, approved by the Tech Lead in the portal on the merged commit; pipeline green; refusal tests per story; srs.md, data-model.md, openapi.yaml and traceability.md changed in the same pull request as the code they describe.

## Risks and dependencies

- The transitions all go through one schema and one state function; #9 builds them and #33 and #10 reuse them.
- CR-001 depends on the per-week rules from sprint 1 and on #9 for approving a series.
- If time runs short, the per-week cancellation (C2) moves to sprint 3; the preview and creation of a series stay.
