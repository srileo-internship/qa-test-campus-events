# Career

Purpose: what this project proves about me, each claim with its evidence. Reviewed at gate G7.

## Profile summary

Junior full-stack engineer who designs from requirements to a tested release: I interviewed a client, wrote the specification, put the critical rule where it cannot be bypassed, tested it under concurrency, and ran a release and an incident review. TypeScript, Next.js, PostgreSQL.

## Résumé lines

- Enforced "no double booking" with a PostgreSQL exclusion constraint on a time range including a 30-minute gap, so two simultaneous submissions produce exactly one booking. Evidence: `db/migrations/002_venue_slot.sql`, ADR-0004, test "lets exactly one of two clubs win when both submit the same slot at once (R-02)" in `tests/integration/venue-hold.test.ts`.
- Wrote 198 unit and integration tests and 22 end-to-end runs, at 97% line coverage, testing each rule at both sides of its boundary. Evidence: `docs/04-testing/test-report.md`, `docs/04-testing/coverage/coverage-summary.json`.
- Analysed a mid-project change request, agreed its scope and order with the client, and delivered its first slice; its effect on the sign-in schedule still needed her confirmation. Evidence: `docs/03-implementation/change-requests/CR-001-impact.md`, #42, #49, pull request #48.
- Built a deploy pipeline that runs only after CI passes, migrates the database first and checks the deployed commit; tested locally with a rehearsed rollback, not yet run against a production host. Evidence: `.github/workflows/deploy.yml` (#76), `docs/05-operations/postmortem-INC-001.md`.
- Found and fixed 6 defects during testing, each with a regression test, and logged the rest with reasons. Evidence: issues labelled `defect`, pull requests #59, #60, #63, #72.

## Skills demonstrated

Requirements and acceptance criteria (srs.md); relational design with constraints (data-model.md, migrations); API design with OpenAPI (openapi.yaml); testing at three levels (tests/); CI/CD and Docker (workflows, Dockerfile); incident response (postmortem-INC-001.md); working from code review (sprint reviews).

## Interview stories

- **Something went wrong:** INC-001. Two clubs held the same hall; production was behind main and a migration had never run. I kept both bookings until the client decided, found the cause with three queries, and made migrating part of every deploy.
- **A mistake of mine:** I rewrote the client's agreed change-request record without asking (#48). The reviewer caught it; I restored it and wrote my change as a proposal next to it.

## Next steps

Build sign-in and the first screens on this project; learn authentication and session security properly (OWASP ASVS chapter 3); practise estimating with review time included.
