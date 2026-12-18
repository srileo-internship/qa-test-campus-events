# Incident review: INC-001

Purpose: a blameless review of the first production incident. Reviewed at gate G6.

INC-001 was the portal's incident drill on 18 Dec 2026: a simulated production incident run by the Release Manager (an AI role). Production for this project is not provisioned, so the times and query results below are those given in the drill. The causes and actions apply to the real system and were acted on in this repository.

## Summary

On a Saturday morning two clubs arrived at Seminar Hall 1 with approved bookings for the same time. Production was running an old build whose submit path checked "is the slot free?" before saving, outside a transaction, and the database migration that adds the double-booking constraint (002_venue_slot) had never been applied there, so nothing refused the second booking. The events office kept one booking and moved the other club to Seminar Hall 2; main was deployed and the migrations applied, after which an overlapping submission was refused. The double booking affected one hall on one day.

## Timeline

All times IST, 18 Dec 2026, as given in the drill. Measured: from logs or queries. Inferred: reasoning.

- Tuesday 16:05 and 16:07: the two bookings approved (measured: request history); the two submissions had been 400 ms apart (measured: request logs).
- Saturday morning, shortly after bookings opened: front desk and both club secretaries report two clubs holding the same slot (measured: alert). Sev 2.
- +0 min: triage. Front desk asked to keep both bookings unchanged; the events office to decide who uses the hall from the approval history.
- +5 min: queries on production: both rows have overlapping, non-null slots and are approved; the constraint `event_request_no_overlap` does not exist (measured); `schema_migrations` lists only 001 (measured).
- +10 min: logs show both submissions ran a "slot free?" check before either was saved, 400 ms apart (measured). Main has no such check, so production was running an older build (inferred); `/health` reported `4f1c2a0`, main's head was `2dd5e48` (measured).
- +15 min: overlap query across all venues, holding states only, with the 30-minute gap: one pair, the two Seminar Hall 1 bookings (measured).
- 10:42: written decision from the events office: the booking approved first keeps the hall; the other moves to Seminar Hall 2, same times (measured: decision).
- After 10:42: second booking cancelled with the reason in its history; club told in writing; main deployed; `npm run db:migrate` applied 002 and 003; constraint present; an overlapping test submission refused with 409 and deleted (measured).
- Close: overlap query re-run, zero pairs; no 5xx since the deploy; contained after the deploy-job review.

## Cause

Why did two clubs get the same slot? Both submissions were accepted.
Why were both accepted? The running build checked availability and then saved in two steps, outside a transaction, and both checks ran before either save (400 ms apart).
Why did the database not refuse the second? The exclusion constraint that guarantees one booking per slot comes from migration 002, which had not been applied in production.
Why was it not applied? Migrations were a manual step in the runbook, separate from deploying, and nothing checked that the schema matched the code.
Why did no one notice production was behind? Nothing compared the deployed commit with main; `/health` reported it, but nobody looked.

Root cause in the process: deploying and migrating were separate manual steps with no check that production runs the intended commit and schema. The code's own guarantee (ADR-0004: the database refuses clashes) only holds if its migration runs.

## Impact

Two clubs, one hall, one Saturday. One club moved to another hall at the same time; no event was cancelled. No data was lost or exposed. No other overlap existed in the 30 days of approvals checked.

## Actions

| # | Action | Owner | Due | Issue |
| - | ------ | ----- | --- | ----- |
| A1 | Deploy only from CI on main, run migrations before the new version takes traffic, fail the deploy on a migration error and print the applied list | Developer | Done 18 Dec | #75 (merged in #76) |
| A2 | After every deploy, fail if `/health` does not report the deployed commit | Developer | Done 18 Dec | #75 (the last step of `deploy.yml`) |
| A3 | Run the simultaneous-submission test (one winner) against the deployed build, not only the test database | Developer | Before the first real release | #81 |
| A4 | Nightly `pg_dump` of production to the college's storage, and a migration-state check for every environment | Developer | Before real data goes in | #82 |
| A5 | Runbook entry for this failure: symptom, confirmation query, fix | Developer | Done 18 Dec | runbook.md, Common failures |

## What went well

- Keeping both bookings unchanged until the events office decided in writing: no club lost its slot by a guess.
- The overlap query used the same holding states and gap as the constraint, so it found exactly what the constraint would refuse.
- `/health` reporting the commit made the old build visible within minutes.
- The migrate script applies each file in its own transaction and records it, so 002 and 003 could not run out of order.
