# Project name

_One sentence: what the application does and for whom. For example: "A web application that lets students of a college library reserve books and lets librarians manage loans."_

**Live application:** _the HTTPS address, once deployed in phase 5_ · **Demo video:** _the link, in phase 6_

> This repository was created from the Srileo internship Full-Stack template. It is the intern's own
> work for a fictional client; rewrite this README as the project grows, and keep this note.

## What it does

_Three to five bullet points in the client's language: who uses it and what they can do. Add one screenshot of the main screen once it exists (store images in `docs/images/`)._

## Tech stack

TypeScript, React with Next.js (App Router), Node.js 22, PostgreSQL, Vitest, Playwright, ESLint,
Prettier, GitHub Actions and Docker. _Add the libraries you introduce, such as the authentication
library and the validation library, with a link to the decision record for each._

## How to run

### Prerequisites

- Node.js 22 (the version in `.nvmrc`) and npm
- Git
- Docker Desktop or Podman, for the local database
- Run `npm run check:env` to check all of them; it writes `docs/00-onboarding/environment.md`.

### Run locally

```bash
npm ci
cp .env.example .env            # then fill in the values; never commit .env
docker run --name project-db -e POSTGRES_USER=app -e POSTGRES_PASSWORD=app \
  -e POSTGRES_DB=app -p 5432:5432 -d postgres:18-alpine
npm run dev
```

Open http://localhost:3000. The health check answers at http://localhost:3000/health with
`{ "status": "ok", "commit": "…" }`.

### Test and check

| Command                 | What it does                                                                     |
| ----------------------- | -------------------------------------------------------------------------------- |
| `npm test`              | Unit tests, plus integration tests when `DATABASE_URL` is set in the environment |
| `npm run test:coverage` | The same, and writes `docs/04-testing/coverage/coverage-summary.json`            |
| `npm run test:e2e`      | Playwright end-to-end tests (see below)                                          |
| `npm run lint`          | ESLint                                                                           |
| `npm run typecheck`     | TypeScript, without building                                                     |
| `npm run format`        | Prettier: formats code and documents                                             |
| `npm run build`         | Production build                                                                 |

Integration tests in `tests/integration/` need a running database. Start the container above,
then run `DATABASE_URL=postgres://app:app@localhost:5432/app npm test` (in PowerShell, set
`$env:DATABASE_URL` first). Without `DATABASE_URL` they are skipped.

### End-to-end tests

The Playwright smoke tests in `tests/e2e/` are not part of the pipeline in the template.

```bash
npx playwright install --with-deps chromium   # once
npm run test:e2e                              # starts the app and runs the tests
E2E_BASE_URL=https://your-app.example npm run test:e2e   # against a deployed address
```

On GitHub, open **Actions → End-to-end tests → Run workflow**. In phase 4, add `push` and
`pull_request` triggers to `.github/workflows/e2e.yml` so every test level runs in the pipeline.

### Run in Docker

```bash
docker build --build-arg COMMIT_SHA=$(git rev-parse HEAD) -t project .
docker run --rm -p 3000:3000 --env-file .env project
```

## Architecture

_Two or three sentences on the main parts and how a request flows through them, then the container
diagram from `docs/02-design/architecture.md` (copy the Mermaid block) and links to the key decision
records._

## Documentation

Every document lives in `docs/` at a fixed path, because the review board reads it there. Each
starts as a stub: a purpose line, the headings the review expects, and guidance in italics. Replace
the guidance with your own content and keep the `##` headings exactly as they are.

| Document                                                                                                         | What it holds                                   | Gate  |
| ---------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- | ----- |
| [Environment check](docs/00-onboarding/environment.md)                                                           | Toolchain proof, written by `npm run check:env` | G0    |
| [Interview notes](docs/01-requirements/interview-notes.md)                                                       | Questions to the client and the answers         | G1    |
| [Requirements specification](docs/01-requirements/srs.md)                                                        | Scope, user stories, quality requirements       | G1    |
| [Risk register](docs/01-requirements/risk-register.md)                                                           | Risks and responses                             | G1    |
| [Architecture](docs/02-design/architecture.md)                                                                   | Context and container diagrams                  | G2    |
| [Data model](docs/02-design/data-model.md)                                                                       | Entities, tables, workflow states               | G2    |
| [API contract](docs/02-design/api/openapi.yaml)                                                                  | OpenAPI 3.1 description of every endpoint       | G2    |
| [User interface](docs/02-design/ui.md)                                                                           | Screens, flows, accessibility                   | G2    |
| [Test strategy](docs/02-design/test-strategy.md)                                                                 | Test levels, tools, data                        | G2    |
| [Security design](docs/02-design/security.md)                                                                    | Threats and mitigations                         | G2    |
| [Traceability](docs/02-design/traceability.md)                                                                   | Requirement to design, code and test            | G2 on |
| [Decision records](docs/02-design/adr/)                                                                          | One file per significant decision               | G2 on |
| [Sprint 1 plan](docs/03-implementation/sprint-1-plan.md) and [review](docs/03-implementation/sprint-1-review.md) | Commitment and outcome                          | G3    |
| [Sprint 2 plan](docs/03-implementation/sprint-2-plan.md) and [review](docs/03-implementation/sprint-2-review.md) | Commitment and outcome                          | G4    |
| [Change request impact](docs/03-implementation/change-requests/CR-001-impact.md)                                 | Impact analysis of the client's change          | G4    |
| [Test plan](docs/04-testing/test-plan.md)                                                                        | Test cases mapped to requirements               | G5    |
| [Test report](docs/04-testing/test-report.md)                                                                    | Results, coverage, defects                      | G5    |
| [Security checklist](docs/04-testing/security-checklist.md)                                                      | OWASP Top 10 with evidence                      | G5    |
| [Acceptance sign-off](docs/04-testing/acceptance-signoff.md)                                                     | The client's acceptance decision                | G5    |
| [Accessibility and performance](docs/04-testing/accessibility-performance.md)                                    | Lighthouse and manual checks                    | G5    |
| [Environments](docs/05-operations/environments.md)                                                               | Where it runs and how it is configured          | G6    |
| [Runbook](docs/05-operations/runbook.md)                                                                         | Deploy, rollback, common failures               | G6    |
| [Release notes v1.0.0](docs/05-operations/release-notes-v1.0.0.md)                                               | What the first release contains                 | G6    |
| [Incident review INC-001](docs/05-operations/postmortem-INC-001.md)                                              | The incident drill, blameless                   | G6    |
| [Handover](docs/06-handover/handover.md)                                                                         | What the next developer needs                   | G7    |
| [Retrospective](docs/06-handover/retrospective.md)                                                               | What worked and what did not                    | G7    |
| [Demo script](docs/06-handover/demo-script.md)                                                                   | The plan and link for the demo video            | G7    |
| [Career](docs/06-handover/career.md)                                                                             | Résumé lines backed by evidence                 | G7    |
| [Changelog](CHANGELOG.md)                                                                                        | Every notable change, by release                | G3 on |

## How work is done here

- Every change reaches `main` through a pull request that links one issue and fills in the pull
  request template.
- Branches are named `type/short-description`, for example `feat/renew-loan`, and commit messages
  follow [Conventional Commits](https://www.conventionalcommits.org/).
- Pull requests are merged with **Squash and merge**, so the pull request title becomes the commit
  on `main`. Give every pull request a Conventional Commit title, for example
  `feat(loans): allow a member to renew a loan twice`.
- Issues are created from the templates in `.github/ISSUE_TEMPLATE/` (story, defect, change
  request). Run `scripts/setup-labels.sh` once, with the GitHub CLI signed in, to create the
  `story`, `defect` and `change-request` labels they apply.
- The pipeline (`.github/workflows/ci.yml`) lints, type-checks, tests, builds, audits dependencies
  and scans the history for secrets on every pull request and every push to `main`.

## Author

_Your name, your degree, college and year, the internship track, and where to reach you
professionally (GitHub profile, LinkedIn). No phone number or home address._

## Licence

[MIT](LICENSE)
