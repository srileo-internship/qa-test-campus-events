# Architecture

Purpose: how the Campus Event Office system is built and why, so the requirements in `srs.md` can be traced to the parts that meet them. Reviewed at gate G2.

## Overview

One Next.js application serves the pages and the JSON API (route handlers) and runs on a free hosting tier. All rules (field limits, the notice period, venue clashes, the approval chain) live in a domain layer that both the pages and the API call, so no rule exists twice. PostgreSQL holds the data and enforces the two rules that must survive a race: no overlapping bookings in one venue (REQ-004, REQ-027) and the per-club limit of waiting requests (REQ-019). Sign-in uses Google with a domain check (REQ-001); email goes through a free transactional email service (REQ-018).

## Context diagram

```mermaid
flowchart LR
  organiser["Organiser (club secretary)"] --> app["Campus Event Office system"]
  approver["Department approver"] --> app
  security["Security officer"] --> app
  office["Events office"] --> app
  estate["Estate office"] --> app
  website["College website"] -->|"reads approved events, no sign-in"| app
  app -->|"sign-in"| google["Google sign-in (college accounts)"]
  app -->|"notification emails"| email["Email service (free tier)"]
```

## Container diagram

```mermaid
flowchart TB
  subgraph host["Hosting free tier"]
    pages["Pages: Next.js React server components"]
    api["JSON API: Next.js route handlers"]
    domain["Domain layer: rules, workflow, validation (zod)"]
    repo["Repository: SQL through node-postgres"]
    jobs["Daily job: 3-day approver reminder check, next-day estate list"]
  end
  pages --> domain
  api --> domain
  jobs --> domain
  domain --> repo
  repo --> db[("PostgreSQL 18, managed free tier")]
  domain --> mail["Email adapter"] --> email["Email service"]
  api --> auth["Auth.js session with Google"]
```

| Container | Responsibility | Technology |
| --------- | -------------- | ---------- |
| Pages | Screens for each role (see `ui.md`); forms post to server actions that call the domain layer | Next.js 16, React 19 server components |
| JSON API | The contract in `api/openapi.yaml`, including the public events feed | Next.js route handlers |
| Domain layer | Every rule in the SRS: field limits, notice, capacity, workflow transitions, who may act | TypeScript, zod schemas shared with the forms |
| Repository | All SQL; one transaction per command; maps rows to domain types | node-postgres (`pg`) |
| Daily job | Marks requests waiting 3 working days for office approval; prepares the estate list | Scheduled call of a protected route by the host's cron |
| PostgreSQL | Data, constraints (exclusion constraint for venue clashes), 5-year history | PostgreSQL 18 |

## Request walkthrough

Submitting a request (REQ-003, REQ-004, REQ-026): the organiser posts the form; the server action validates it with the shared zod schema (field errors go back next to the fields, QR-005); the domain layer checks the notice period (7 or 14 days), capacity and the club's waiting count; the repository opens a transaction, inserts the booking row and the history row, and commits. If another club submitted an overlapping slot a moment earlier, the exclusion constraint rejects the insert and the user sees "This venue is taken from 11:00 to 13:00" instead of a second booking. If the database is unreachable, the action fails closed with a retry message and nothing is half-saved, because the request and its history are written in one transaction. If the email service is down, the state change still commits and the email is retried by the daily job (REQ-018 is a should, the workflow must not depend on it).

## How the design meets the quality requirements

- QR-001 (400 students on the calendar, 25 requests a day, within 2 seconds): the calendar is one indexed range query on approved bookings for a week (index on venue and time range); pages are server-rendered and cached for 60 seconds, because approved events change rarely; trade-off: an approval can take up to a minute to appear for everyone, which the client's "within 2 seconds" allows.
- QR-002 (volumes): about 60 requests a month means a few thousand rows a year; no partitioning is needed, and list endpoints are paginated anyway.
- QR-003, QR-004, QR-005 (accessibility, 360-pixel screens, field errors): semantic HTML forms with labels, one column below 600 pixels, errors rendered next to fields with `aria-describedby` (see `ui.md`).
- QR-006 (5-year history): an append-only `request_events` table, never deleted by the application; a yearly job deletes events older than 5 years after the event date.

## Deployment

A free hosting tier for the application (ADR-0002) with a managed PostgreSQL free tier in the same region. Environment variables hold the database URL, the Google client secret and the email key; nothing secret is committed (`.env.example` lists the names). `/health` reports the commit. Preview deployments per pull request, production from `main`.

## Decisions

- [ADR-0002: Hosting and database](adr/0002-hosting-and-database.md)
- [ADR-0003: Sign-in with Google restricted to the college domain](adr/0003-authentication.md)
- [ADR-0004: Enforce venue clashes in the database](adr/0004-venue-clash-in-the-database.md)
- [ADR-0005: Plain SQL through a repository instead of an ORM](adr/0005-data-access.md)
- [ADR-0006: Series data access stays in the request repository](adr/0006-series-data-access-in-the-request-repository.md)
