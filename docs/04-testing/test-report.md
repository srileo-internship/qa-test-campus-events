# Test report

Purpose: the honest result of testing the release candidate: what passed, what failed, what is not covered. Reviewed at gate G5.

## Summary

Tested: main at `3a5b4d2` (after the fixes made during testing), 17 Dec 2026, and this pull request's head, which adds only documents and the coverage summary.

- Automated: 197 unit and integration tests passed and 1 was skipped by design; 22 end-to-end tests passed (11 tests on desktop and on mobile). No test fails.
- Defects: 19 logged as issues. 6 fixed and closed (#52, #53, #54, #55, #56, #69). Open: 1 critical (#51, sign-in), 10 major (#57, #58, #77, #78, #87 to #92), 2 minor (#70, #71), all deferred with a reason. Every acceptance test the client did not accept now has a defect. (The first version of this report said 12 when there were 11; corrected, and #77 and #78 were logged from the acceptance session afterwards.)
- Recommendation: **do not release** until sign-in (#51) is built. The rules are well tested, but no user can use the system: the client accepted 3 of her 14 acceptance tests.

## Results by level

From the pipeline runs on main at `3a5b4d2` ("CI" and "End-to-end tests" on that commit, Actions tab) and a local run with PostgreSQL that gives the same counts.

| Level       | Total | Passed | Failed | Skipped |
| ----------- | ----- | ------ | ------ | ------- |
| Unit        | 147   | 147    | 0      | 0       |
| Integration | 51    | 50     | 0      | 1       |
| End-to-end  | 22    | 22     | 0      | 0       |

The skipped integration test is `tests/integration/database-present.test.ts`. It runs only when `CI=true`, where it fails the pipeline if `DATABASE_URL` is missing, so the integration suites can never be skipped silently there. On a laptop it is skipped by design. The 22 end-to-end tests are 11 tests run in two projects, desktop and mobile.

Manual: the acceptance session with the client (see acceptance-signoff.md) and the accessibility checks (see accessibility-performance.md).

## Coverage

From `docs/04-testing/coverage/coverage-summary.json`, written by `npm run test:coverage` with PostgreSQL running, on the commit of this pull request:

| Measure    | Covered | Total | Percent |
| ---------- | ------- | ----- | ------- |
| Lines      | 327     | 337   | 97.03   |
| Statements | 389     | 408   | 95.34   |
| Functions  | 100     | 108   | 92.59   |
| Branches   | 233     | 256   | 91.01   |

Every module in `src/lib/requests` has 98 to 100 percent of lines covered. Low coverage, and whether it matters:

- The four API route files (`src/app/api/requests/**/route.ts`) show 0 percent: each is one line that wires a handler to its dependencies. The handlers they call are 100 percent covered by unit tests, and the routes themselves are exercised by the end-to-end tests, which coverage does not count. It does not matter.
- `src/lib/auth/caller.ts` shows 0 percent because sign-in is not built; it returns null. The end-to-end tests check its effect (401 everywhere). It will matter when sign-in lands.
- Branches in `repository.ts` (72.7 percent): the uncovered branches are the error translations for database errors other than the clash (for example a lost connection during a series). They are the paths that fail closed with 500; a test that breaks the connection mid-transaction is a gap below.

Coverage shows code that ran, not code that was checked. What I rely on more is that each rule is tested at its boundaries from both sides (6 and 7 days, 120 and 121 seats, 20:00 and 20:01, 15 and 30 minutes) and that the race conditions are tested against the real database.

## Defects

| Issue | Summary | Severity | Status | Reason if deferred |
| ----- | ------- | -------- | ------ | ------------------ |
| #51 | Nobody can sign in; every API call is refused (REQ-001) | Critical | Open, deferred | Moved out of sprint 2 by CR-001. First story of the next sprint; blocks release. |
| #52 | The request list ignored the `state` and `venueId` filters | Major | Fixed (#59) | |
| #53 | Responses omitted `needsSecurity` and `lateCancellation` | Major | Fixed (#59) | |
| #54 | The contract's time pattern allowed 00:00 to 22:59 | Minor | Fixed (#60) | |
| #55 | The contract offered `equipment`, which the server refuses | Minor | Fixed (#60) | |
| #56 | A repeated week in `skipWeeks` was silently merged | Minor | Fixed (#63) | |
| #57 | Approvers have no waiting list (REQ-006, REQ-016) | Major | Open, deferred | Needs a signed-in approver (#51). Next sprint, after sign-in. |
| #58 | The events office cannot give final approval (REQ-010) | Major | Open, deferred | Needs sign-in for the role check (#51). Next sprint with #57. |
| #69 | The favicon was missing, which logged a browser error | Minor | Fixed (#72) | |
| #70 | The application connects to the database as the table owner | Minor | Open, deferred | Fixed at deployment (G6) with a separate migration owner and a restricted application role. |
| #71 | Refused requests are not logged | Minor | Open, deferred | Needs a signed-in caller's ID to be useful (#51). Next sprint. |
| #77 | Field errors cannot be shown next to their fields: no request form (acceptance test 2) | Major | Open, deferred | The form is the first screen after sign-in (#51). Next sprint. |
| #78 | No screen shows a request's states as it moves (acceptance test 3) | Major | Open, deferred | A request detail screen after the form. Next sprint. |
| #87 | Security cannot add conditions when clearing (REQ-008, acceptance test 11) | Major | Open, deferred | Not built; next sprint after sign-in. |
| #88 | Security cannot send back; a sent-back request cannot be edited (REQ-028, REQ-011, test 8) | Major | Open, deferred | Not built; next sprint. |
| #89 | An approved request cannot be changed (REQ-012, test 9) | Major | Open, deferred | Not built; next sprint with #47. |
| #90 | An organiser cannot cancel a request (REQ-014, test 10) | Major | Open, deferred | Not built; next sprint. |
| #91 | There is no calendar of approved events (REQ-015, test 12) | Major | Open, deferred | Not built; next sprint. |
| #92 | The website cannot fetch the next 30 days of events (REQ-017, test 14) | Major | Open, deferred | Not built; it needs no sign-in, so it can come first. |

Every closed defect's issue names its fixing pull request and the regression test that guards it.

Every fixed defect has a test that failed before the fix or would fail if it came back (named in its pull request). One more mistake was found in my own process, not in the product: a `node_modules` link committed with #63, removed in #68, with the ignore pattern corrected.

Defects found late: #52 and #53 were in the code since sprint 1 and were found only when I wrote the test plan against the contract, not by a test. The lesson is in the plan: TC-009 and TC-010 now test the contract's promises, and `tests/unit/contract.test.ts` compares the contract with the server rules.

## Gaps and limitations

- **No screens.** Every must-have criterion that needs a screen (the form, the lists, the calendar) cannot be tested, and the keyboard walk-through of the main workflow could not be done. The home page is still the template's.
- **Not built, so not tested:** REQ-001, REQ-008, REQ-010 (the events office's approval), REQ-012, REQ-014, REQ-015, REQ-016, REQ-017 and submitting a series (#47). TC-002 and TC-047 record two of them as cases that cannot run.
- **Requirements tested only at the API**, not through a browser: drafts, submission, approval, clearance, sending back and the series.
- **Failure paths not tested:** a database connection lost in the middle of a transaction; I rely on PostgreSQL rolling back, which `saves nothing when a kept week is taken` shows for the clash case only.
- **Not tested:** load (QR-001's 2-second target at the client's load), a screen reader, browsers other than Chromium, and the live environment (deployment is G6).

## Gaps ranked by risk

1. **Access control in real sessions (#51).** Highest: likely to go wrong when sign-in lands, and a mistake shows one club another club's requests. First thing to automate: a signed-in end-to-end run per role.
2. **The request form and the waiting lists (#57, #77, #78).** Every acceptance test the client refused depends on them.
3. **Edits after approval and cancellation (REQ-012, REQ-014).** They touch the venue hold; a bug there double-books a hall.
4. **The database role and logging of refusals (#70, #71).** Less likely to cause harm, but needed before going live.
5. **Load for QR-001 and a screen reader run.** Needed before the fest, not before the first users.

## Recommendation

**Do not release.** The rules the client cares about most (notice periods, venue clashes with the 30-minute gap, seats, the security limits, department-only approval) are implemented and tested at their boundaries and under concurrency, and the client accepted all three she could see. But the release has no sign-in and no screens, so no organiser, approver or officer can use it, and the client did not accept 11 of 14 acceptance tests.

Conditions to release: #51 (sign-in) built and tested; the organiser's request form and the approvers' waiting list (#57) built; the events office's approval (#58); then a second acceptance session with the client on the deployed application. #70 is fixed at deployment.
