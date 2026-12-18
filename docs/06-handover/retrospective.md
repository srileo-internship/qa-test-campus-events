# Project retrospective

Purpose: an honest look back at the whole project. Reviewed at gate G7.

## What I set out to do

Replace the college's paper event form: one place for every request, the right approvals in the right order, and no double bookings, for a client who also asked mid-project for weekly series bookings.

## What went well

- Putting the clash rule in the database (ADR-0004). INC-001 later showed why: the guarantee holds only if the migration runs, and when it ran, a test submission was refused.
- Testing every rule from both sides of its boundary (6 and 7 days, 120 and 121 seats, 20:00 and 20:01), and the two concurrency tests against real PostgreSQL.
- Reviews: the Tech Lead's comments found real faults, such as another department's classroom approved outright (#44) and comments counted in UTF-16 units (#45).
- Saying plainly in the test report that the release should not ship.

## What did not go well

- I built rules before screens. Every acceptance test the client refused needed a screen or sign-in, and she accepted 3 of 14.
- I moved sign-in out of sprint 2 for the change request, and the client did not remember agreeing to it. A decision that big needed her written confirmation.
- Two defects (#52, #53) lived from sprint 1 to testing because I tested against the stories but not against the contract.
- I rewrote the client's agreed change-request record on my own (#48) and had to restore it.
- I merged one documents pull request before its checks reported, and committed a `node_modules` link by mistake (#63, fixed in #68).

## Estimates against actuals

| Sprint | Estimated (h) | Actual (h) | Note |
| ------ | ------------- | ---------- | ---- |
| Sprint 1 | 30 | 36 | Under-estimated tests for the venue hold |
| Sprint 2 | 37 | 32 | Delivered less: the series was split, and its second half is still open (#47) |

Sprint 2's actuals look better than sprint 1's only because the scope shrank. The pattern in both: review rounds and boundary tests took about a quarter of the coding time, and I had estimated neither.

## What I learned

- A constraint in the database is worth more than a check in code, and is worth nothing if its migration does not run.
- Test the promises in the contract, not only the stories.
- An agreed record belongs to the client; propose changes next to it.

## What I would do differently

- Build one thin slice end to end first: sign-in, one form, one list, then the rules behind them.
- Put review time and both-sides boundary tests into every estimate.
- Get every scope change confirmed in writing by the client the same day.
- Provision production in the first sprint, so deploying is routine long before release.
