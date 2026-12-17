# Test strategy

Purpose: how you will know the system works, decided before you build it. Reviewed at gate G2; the test plan in phase 4 follows from it.

## Objectives and scope

_What testing must show (every must-have requirement works, refusals are enforced, quality requirements are met) and what is out of scope for testing, with a reason._

## Test levels

_For each level, what it tests, the tool and where the tests live. A strong answer gives a realistic proportion: many unit tests, fewer integration tests, a handful of end-to-end tests._

| Level       | What it tests                                  | Tool       | Location                                    |
| ----------- | ---------------------------------------------- | ---------- | ------------------------------------------- |
| Unit        | One function, no network, no database          | Vitest     | `src/**/*.test.ts` or `tests/unit/`         |
| Integration | Code with real parts: database, route handlers | Vitest     | `tests/integration/` (needs `DATABASE_URL`) |
| End-to-end  | The running application through the browser    | Playwright | `tests/e2e/`                                |

## Quality requirements

_How each quality requirement (QR-001 …) will be measured: the tool, the conditions and the pass mark. For example Lighthouse for accessibility and performance, a small load script for response time._

## Test data

_Where test data comes from (a seed script, factories in tests), how each run starts from a known state, and confirmation that all data is synthetic._

## Environments and automation

_Where each level runs: your laptop, the pipeline (which jobs), the live environment. Say which tests block a merge._

## Entry and exit criteria

_When testing of a feature can start, and when the system is ready to release: for example all must-have requirements tested and passing, no open critical or major defects, coverage of core modules as the gate's rubric requires._
