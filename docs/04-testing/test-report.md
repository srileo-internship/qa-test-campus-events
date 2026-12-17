# Test report

Purpose: the honest result of testing the release candidate: what passed, what failed, what is not covered. Reviewed at gate G5.

## Summary

_The commit tested, the date, and a three-line verdict: how many cases passed, the open defects by severity, and whether you recommend release._

## Results by level

_Numbers from the pipeline run on the tested commit, with a link to that run._

| Level       | Total | Passed | Failed | Skipped |
| ----------- | ----- | ------ | ------ | ------- |
| Unit        |       |        |        |         |
| Integration |       |        |        |         |
| End-to-end  |       |        |        |         |

## Coverage

_Line, branch and function coverage of core modules from `docs/04-testing/coverage/coverage-summary.json`, written by `npm run test:coverage`. Commit the summary from the tested commit. Name the core modules with low coverage and say whether that matters._

## Defects

_Every defect issue raised during testing: its severity and status. A deferred defect needs a reason and a plan. Link each issue._

| Issue | Summary | Severity | Status | Reason if deferred |
| ----- | ------- | -------- | ------ | ------------------ |
| #     |         |          |        |                    |

## Gaps and limitations

_Requirements without a test, cases you could not automate, environments you did not test (a browser, a screen size), and why. Reporting a gap honestly scores better than hiding it._

## Recommendation

_Release, release with conditions, or do not release, with the reasons and the conditions._
