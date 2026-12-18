# Handover

Purpose: everything the engineer who takes over needs, in the order they need it. Reviewed at gate G7.

## What the system does

Clubs request a hall and a time; department approvers, security and the events office approve in the order the college agreed (srs.md, Workflow states); a hall is held from submission and the database refuses any clash, gap included. Built: drafts, submission, approval, clearance, sending back, the weekly series preview. Not built: sign-in and screens.

## Where everything is

- Code: `src/lib/requests/` (rules, workflow, handlers, the one SQL repository, `slot.ts`), `src/app/api/` (routes), `db/migrations/` (001 to 003).
- Tests: `tests/unit/`, `tests/integration/` (need PostgreSQL), `tests/e2e/` (Playwright).
- Pipeline: `.github/workflows/ci.yml`, `e2e.yml`, `deploy.yml`.
- Documents: `docs/01-requirements` to `docs/06-handover`; decisions in `docs/02-design/adr/`.
- Work tracking: GitHub issues, labels `story`, `defect`, `change-request`.

## How to run, test and deploy

README.md for running and testing; runbook.md for deploying, rolling back and the common failures; environments.md for every variable and where it is set.

## Current state

Release v1.0.0 (tag on `1f4ad68`). Not live: production is not provisioned. Open defects in order of risk: #51 sign-in (critical, blocks release), #57 approvers' waiting list, #77 request form, #78 request page, #58 events office approval (major), #70 database role, #71 logging of refusals (minor). Open work: #47 submitting a series together (the client has not agreed the split yet), #81 and #82 from INC-001.

## Technical debt and risks

- Access control has only been tested with injected callers; the first real sessions (#51) are the highest risk (test-report.md, Gaps ranked by risk).
- `repository.ts` holds four repositories (ADR-0006); split it when it passes about 400 lines or series get their own approvals.
- The contract and the server are compared only for times and fields (`tests/unit/contract.test.ts`); responses are not yet validated against the OpenAPI schema.
- Migrations only add; keep it that way so a rollback never needs a schema change.

## Access to transfer

By role, never with the secrets: the GitHub repository's admin role; the hosting and database accounts once created, which should be opened under the college IT office's address (environments.md, Access); the `production` environment's secrets, to be rotated after the transfer (environments.md, Rotate a secret).

## The first week

1. Run it from the README and get all tests green locally.
2. Read ADR-0004 and the INC-001 review: the clash constraint is the system's core guarantee.
3. Build sign-in (#51) with Auth.js and Google as ADR-0003 decided, and a signed-in end-to-end test per role.
4. Provision production (environments.md), set the secrets, let `deploy.yml` do the first deploy, and repeat the rollback rehearsal there.
5. Then the request form (#77) and the approvers' waiting list (#57), and a second acceptance session with the client.
