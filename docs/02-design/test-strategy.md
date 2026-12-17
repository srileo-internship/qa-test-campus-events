# Test strategy

Purpose: how the system will be tested, at which level, with which data, and how each quality requirement will be measured. Reviewed at gate G2.

## Objectives and scope

Prove every acceptance criterion in `srs.md` (including each refusal case), measure QR-001 to QR-006, and catch the two highest risks early: a skipped approval step (R-01) and a double booking under concurrency (R-02). Out of scope: load beyond the client's stated peak, and browsers older than two years.

## Test levels

| Level       | What it tests                                  | Tool       | Location                                    |
| ----------- | ---------------------------------------------- | ---------- | ------------------------------------------- |
| Unit        | One function, no network, no database          | Vitest     | `src/**/*.test.ts` or `tests/unit/`         |
| Integration | Code with real parts: database, route handlers | Vitest     | `tests/integration/` (needs `DATABASE_URL`) |
| End-to-end  | The running application through the browser    | Playwright | `tests/e2e/`                                |

- Unit: the domain layer's rules: field limits (REQ-026), notice (REQ-003), capacity (REQ-005), the security rule (REQ-007), every allowed and refused transition (srs.md, Workflow states). Runs on every push; starts in sprint 1 with the first rule; passing means 100% of the transition table covered.
- Integration: repository and route handlers against a real PostgreSQL: the exclusion constraint (REQ-004, REQ-027), the per-club limit (REQ-019), history rows (QR-006), the public feed returning nothing unapproved (REQ-017). Runs in the pipeline with its PostgreSQL service; passing means every endpoint in `openapi.yaml` has at least one success and one refusal test.
- End-to-end: one journey per role (organiser submits, approver approves, office approves a shared venue, calendar shows it), plus keyboard-only runs (QR-003). Runs on every push to main from phase 4.

## Quality requirements

- QR-001: a k6 script with 400 virtual users opening the calendar over the burst pattern the client confirms (open question), plus 25 submissions in a day, against the deployed preview; pass when 95% of responses are under 2 seconds and none fail.
- QR-002: seed 60 requests a month for a year and 25 in one fest week; pass when the waiting list and calendar stay within QR-001's target.
- QR-003: axe in Playwright reports no serious or critical violation on any page; manual keyboard-only run of every story.
- QR-004: Playwright at a 360-pixel viewport; pass when no page scrolls sideways.
- QR-005: integration and end-to-end tests check that each REQ-026 field error appears next to its field and is announced (aria-describedby, role=alert).
- QR-006: an integration test moves one request through every state and reads its full history; a unit test for the retention rule (5 years after the event).

## Test data

Synthetic and reproducible: a seed script creates the 4 departments, 8 venues, 12 clubs and one user per role with @netravati.example addresses, and builders create requests with sensible defaults. No real names or data. Each integration test runs in a transaction rolled back at the end.

## Environments and automation

Local: `npm test` (unit), `DATABASE_URL=… npm test` (integration). Pipeline: lint, type-check, unit and integration tests with coverage, build, dependency audit, secret scan on every pull request; end-to-end on main from phase 4. The load test runs by hand against the preview before the acceptance session.

## Entry and exit criteria

Entry: a story's code is reviewed and its pipeline is green. Exit for a sprint: every committed story's acceptance criteria have a passing test, line coverage at least 70%, no open defect of high severity. Risks R-01 and R-02 are mapped to the transition-table unit tests and the concurrent-submission integration test.
