# Changelog

All notable changes to this project are recorded in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project
follows [Semantic Versioning](https://semver.org/spec/v2.0.0.html). Add an entry under
"Unreleased" in the same pull request as the change. When you tag a release, move those entries
under a new version heading with the date.

## [Unreleased]

### Added

- Portfolio README, handover, retrospective, demo script and career documents; PORT in .env.example and how to rotate a secret (#85).

## [1.0.0] - 2026-12-18

### Added

- A deploy workflow that runs only after CI passes on main: it migrates first (a failed migration stops the deploy), prints the applied migrations, deploys with the commit recorded and checks that `/health` reports it (INC-001).
- Test plan (50 cases traced to requirements), test report, security checklist, acceptance sign-off, accessibility and performance report with Lighthouse reports, and the coverage summary (G5, #73).
- Project created from the Srileo internship Full-Stack template: Next.js application with a
  `/health` endpoint, unit, integration and end-to-end test setup, pipeline and document stubs.
- Repository linked to the internship portal with its identity token, and the environment check
  recorded with set-up notes (#2).
- Project description, author profile and first questions on the client brief (#3).
- Requirements specification with 25 user stories, quality requirements, roles and workflow states, the record of three client interviews and the risk register (#29).
- Requirements rework after the G1 review: stories split (REQ-026, REQ-027), roles and states linked to stories with allowed transitions, risk owners, open questions recorded (#32).
- REQ-028 for sending a request back, and numeric targets for the accessibility checks (#34).
- Design: architecture and container diagrams, data model, OpenAPI contract, four decision records, test strategy, security design, screens and the traceability matrix (#35).
- Sprint 1 plan (#36).
- Field rules for event requests as a shared schema, with one message per field; routes start using it in #5 (REQ-026, #37).
- Organisers can save a draft request and list their club's requests, page by page; the first database migration and `npm run db:migrate` (REQ-002, #38).
- Organisers can submit a draft; requests inside the notice period (7 days, 14 with outside guests) and audiences larger than the venue's seats are refused (REQ-003, REQ-005, #39).
- A submitted request holds its venue and time, with 30 minutes free after it; the database refuses a second booking, even when two clubs submit at the same moment (REQ-004, REQ-027, #40).
- Sprint 1 review (#41).
- Sprint 2 plan, CR-001 impact analysis and REQ-029 (#43).
- Department approvers approve their own department's submitted requests; a classroom event without security needs is approved at once, a shared venue waits for the events office (REQ-006, #44).
- Department approvers can send a request back with a comment; the organiser sees it in the history and resubmits to the department (REQ-028, #45).
- Events that end after 20:00, have outside guests or more than 200 people wait for security after the department; security clears them (REQ-007, #46).
- Clubs can preview a weekly series of 2 to 8 weeks (each week free, taken or too late), skip weeks, and save the rest as drafts of one series (CR-001, REQ-029, #49).
- Sprint 2 review (#50).

### Changed

- Test plan cases for the six must-have requirements that are not built yet, the corrected defect count with a risk ranking of the gaps, and defects #77 and #78 for the acceptance tests that had none (G5 conditions, #79).
- End-to-end tests run on every pull request and on main, with their own throwaway database, and cover the API's refusal of anonymous callers and the health endpoint; the dependency audit now fails the pipeline on a high or critical advisory.
- srs.md and traceability.md show how CR-001 changes REQ-012, REQ-014, REQ-019 and REQ-024, and ADR-0006 records why the series data access stays in the request repository (G4 condition).
- One slot range (`src/lib/requests/slot.ts`) for the stored slot and the series preview, and one seat rule for requests and series, with a test that the preview and a submission agree at the 30-minute gap (G4 condition, #62).
- The message for a venue that cannot be found is now the same for a request and a series: "This venue is not available. Choose a venue from the list." It was "This venue is no longer available. Choose another venue." for a request and "Choose a venue from the list." for a series (#62).

### Fixed

- The application has an icon, so browsers no longer log a 404 for it (#69).
- A series that lists the same skipped week twice is refused with a message on `skipWeeks`, instead of the repeat being merged silently (#56). A test checks the series endpoint's 400 answer against the contract's Error shape (G4 condition).
- The contract's start and end times allow 07:00 to 22:00, as the server does (#54), and it no longer offers `equipment`, which this release refuses; a test compares the contract with the server rules (#55).
- The request list honours its `state` and `venueId` filters and refuses unknown values (#52); every request carries `needsSecurity` and `lateCancellation`, as the contract requires (#53).

