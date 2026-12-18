# Campus Event Office

A system for a college's events office: student clubs request a venue and a time for an event, each request goes to exactly the people who must approve it, and the database makes a double booking of a hall impossible.

> This repository was created from the Srileo internship Full-Stack template. It is the intern's own
> work for a fictional client.
>
> **Test repository:** this project belongs to a QA test account used to check the Srileo internship
> portal end to end. It is not a real participant's work.

**Live application:** none yet: production is not provisioned (see [environments](docs/05-operations/environments.md)) · **Demo video:** not recorded (see [demo script](docs/06-handover/demo-script.md)) · **Release:** [v1.0.0](https://github.com/srileo-internship/qa-test-campus-events/releases/tag/v1.0.0)

## What it does, and for whom

- **Club organisers** save an event request as a draft and submit it; the hall and time are held the moment it is submitted, with a 30-minute gap either side.
- **Department approvers** approve or send back their own clubs' requests; **security** clears late, large or outside-guest events; shared halls wait for the **events office**.
- A **weekly series** can be previewed week by week and saved (CR-001).

Not yet: sign-in and every screen ([#51](https://github.com/srileo-internship/qa-test-campus-events/issues/51)). Until sign-in lands the API refuses every caller with 401, so the release is not ready for users. The full list is in the [release notes](docs/05-operations/release-notes-v1.0.0.md).

## Run it from a clean clone

Needs Node 22 (`.nvmrc`) and Docker.

```sh
git clone https://github.com/srileo-internship/qa-test-campus-events.git && cd qa-test-campus-events
npm ci
docker run -d --name campus-pg -e POSTGRES_USER=app -e POSTGRES_PASSWORD=app -e POSTGRES_DB=app -p 5432:5432 postgres:18-alpine
cp .env.example .env            # DATABASE_URL already points at the container above
npm run db:migrate              # prints the three applied migrations
npm run dev                     # http://localhost:3000, /health answers {"status":"ok",…}
```

Or the production image: `docker build --build-arg COMMIT_SHA=$(git rev-parse HEAD) -t campus-events .` then `docker run --rm -p 3000:3000 --env-file .env campus-events`.

## Run the tests

```sh
DATABASE_URL=postgres://app:app@localhost:5432/app npm test        # 147 unit and 51 integration tests
DATABASE_URL=postgres://app:app@localhost:5432/app npm run test:coverage
npm run build && npm run test:e2e                                   # Playwright, desktop and mobile
```

Every pull request runs lint, type check, unit and integration tests against PostgreSQL, the build, the dependency audit, the secret scan and the end-to-end tests; main deploys only after all of them pass ([runbook](docs/05-operations/runbook.md)).

## Architecture in brief

A Next.js application: thin API routes call handlers, handlers call pure rules (`src/lib/requests/rules.ts`, `workflow.ts`) and one repository of parameterised SQL (`repository.ts`). The rule that matters most, no two active requests in one hall at overlapping times, is enforced by a PostgreSQL exclusion constraint on a time range that includes the 30-minute gap ([ADR-0004](docs/02-design/adr/0004-venue-clash-in-the-database.md)), so it holds even when two clubs submit in the same instant. Design: [architecture](docs/02-design/architecture.md), [data model](docs/02-design/data-model.md), [API contract](docs/02-design/api/openapi.yaml), [decisions](docs/02-design/adr/).

## Documents

Requirements: [srs.md](docs/01-requirements/srs.md) · Testing: [test report](docs/04-testing/test-report.md) · Operations: [runbook](docs/05-operations/runbook.md), [INC-001 review](docs/05-operations/postmortem-INC-001.md) · Handover: [handover](docs/06-handover/handover.md), [retrospective](docs/06-handover/retrospective.md)

## My role

I was the only engineer: requirements interviews with the client, design, the code and tests, the change request, testing and acceptance, the release and the incident review. AI use is declared with each gate submission.

## Tech stack

TypeScript, Next.js (App Router), Node.js 22, PostgreSQL 18, zod, node-postgres, Vitest, Playwright, GitHub Actions, Docker, gitleaks.
