# Sprint 1 review

Purpose: what the sprint delivered against its plan, what the reviews changed and what to do differently. Reviewed at gate G3.

## Goal outcome

Met. An organiser can save a valid draft and submit it; a request inside the notice period, an audience larger than the venue and a second booking of the same venue at the same time are all refused, the last one by the database even under concurrency (risk R-02). The API is closed (401) until sign-in lands in sprint 2, as the plan said.

## Delivered

| Issue | Requirement | Pull request | Estimate (h) | Actual (h) | Note |
| ----- | ----------- | ------------ | ------------ | ---------- | ---- |
| #30 | REQ-026 | #37 | 6 | 11 | Six review rounds: plain messages for every refusal, prototype-safe errors, a clean lockfile |
| #5 | REQ-002 | #38 | 10 | 9 | First migration and runner; strict paging after review |
| #6 | REQ-003 (and REQ-005 at submission) | #39 | 6 | 6 | Fail closed on a missing venue after review |
| #7 | REQ-004 (and the gap of REQ-027) | #40 | 8 | 10 | Exclusion constraint; time zone and boundary tests after review |
| | | Total | 30 | 36 | |

## Not delivered

Nothing committed was left out. Carried into sprint 2, as planned: sign-in (REQ-001, #4), the Request form screen (so REQ-002, REQ-005 and REQ-027 show their messages to people, not only through the API), and #31 (REQ-027) stays open until that form exists.

## Review feedback

The main comments from the AI Tech Lead and what I did:

- #37: the lockfile carried peer markers from a different npm version. Changed: the diff is now only zod's entry. I first declined with a wrong reason (that npm ci rewrites the file); the reviewer was right and I corrected it.
- #37: unknown keys named toString or __proto__ lost their message. Changed: errors are collected in a null-prototype object, with tests.
- #37: the end-after-start rule could blame the end time when the start was invalid. Changed: the rule runs only when both times are valid.
- #38: page values such as "", 1e2 and a huge page reached the database and gave a 500. Changed: a strict whole-number pattern and a bound of 10,000.
- #38: the migration lock was taken after creating its table. Changed: the lock comes first.
- #38: bundling the runner and the error helpers with the story. Disagreed with a reason the reviewer accepted: they had no other caller, and moving them out would have added unused code.
- #39: a venue that could not be found skipped the seat rule. Changed: it is refused (fail closed).
- #40: nothing proved the slot was stored in India Standard Time. Changed: a test reads the stored range back and checks its exact instants.
- #40: only the cancelled state was tested for freeing a venue. Changed: one test per entry of the active-state list.
- #40: a suggestion to drive those tests through the domain transitions. Not yet possible: the approval transitions arrive with REQ-006; the test comment says so.

## Retrospective

- Keep: writing the refusal tests before asking for a review; the second round of #38, #39 and #40 was short because of it.
- Change: read every review comment in full before answering. In #40 I answered three comments I had not read as "addressed"; the reviewer checked the diff and sent them back. That cost a round and was my fault.
- Try: request a review only after the pipeline on the new commit is green and a minute has passed, so GitHub shows the new commit to the portal.
- Estimates: REQ-026 took almost twice its estimate because each round surfaced a new boundary; next sprint I add review time per story instead of one buffer.
