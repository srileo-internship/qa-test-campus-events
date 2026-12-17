# Risk register

Purpose: the things that could stop this project from succeeding, and what you are doing about each. Started at gate G1 and kept current until handover.

## How risks are scored

Likelihood and impact each from 1 (low) to 3 (high); score = likelihood × impact. Risks scoring 6 or
more are reviewed every week in the Friday report.

## Risks

| ID   | Risk (cause, event, effect) | Likelihood | Impact | Score | Response | Trigger | Owner | Status |
| ---- | --------------------------- | ---------- | ------ | ----- | -------- | ------- | ----- | ------ |
| R-01 | Because the approval chain has conditional steps (security, events office), the workflow code may let a request skip a step, so an event goes ahead without clearance. | 2 | 3 | 6 | Reduce: model the states in one place and test every path in REQ-007 and REQ-010, including refusals. | A test or a review finds a state change outside the workflow module. | Intern (developer) | Open |
| R-02 | Because two clubs can submit for the same venue within seconds in fest week, a race between checks may book both, repeating the double booking the client wants gone. | 2 | 3 | 6 | Reduce: enforce the 30-minute rule in the database (exclusion constraint) as well as in code, and test concurrent submissions. | A load test produces two overlapping submitted requests. | Intern (developer) | Open |
| R-03 | Because the free hosting tier sleeps after inactivity, the first request after a quiet night may take several seconds, so QR-001 (2 seconds) fails in the acceptance test. | 3 | 2 | 6 | Reduce: measure cold starts in phase 5 and keep the service warm or choose a tier that does not sleep; accept for the first request if the client agrees. | First-request time above 2 seconds in staging. | Intern, with Ms Raghavan deciding whether a slow first request is acceptable | Open |
| R-04 | Because the free email service has a daily limit, notifications (REQ-018) may stop in fest week, so organisers miss a sent-back request. | 2 | 2 | 4 | Reduce: check the limit in phase 2 (assumption A5); fall back to in-app notices and a daily digest. | The provider's dashboard shows more than 80% of the daily limit. | Intern (developer) | Open |
| R-05 | Because priorities were inferred from the interviews, not confirmed (A4), a should story may be a must for the client, so sprint 1 misses something essential. | 2 | 2 | 4 | Avoid: confirm the priorities with Ms Raghavan at the start of phase 2, before sprint planning. | The client marks a should story as must. | Ms Raghavan (client) confirms; intern updates the backlog | Open |
| R-06 | Because the 5-year audit history grows with every change, an unindexed history table could slow the waiting list, so QR-001 fails after a few semesters. | 1 | 2 | 2 | Reduce: index the history by request and time in the data model; include it in the load test data. | Waiting-list query above 500 ms in the load test. | Intern (developer) | Open |

## Review log

- 17 Dec 2026: register started after the three client interview sessions.
- 17 Dec 2026: owner column added after the G1 review.
