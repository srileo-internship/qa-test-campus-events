# ADR-0002: Hosting and database

## Status

Accepted, 17 Dec 2026

## Context

The program requires free tiers only. QR-001 asks for 2-second pages with 400 students opening the calendar in fest week; QR-006 needs 5 years of history; the developer is one intern with two sprints. The application is a Next.js app with PostgreSQL (reference stack).

Alternatives considered:

- Render free web service with Render PostgreSQL: one provider, but the free database expires after a set period and the web service sleeps, so the first request after a quiet night is slow (risk R-03).
- Fly.io with a Postgres volume: always-on control, but more operations work (backups, upgrades) than one developer can carry in two sprints.
- Vercel with Neon (chosen): built for Next.js, preview deployments per pull request; Neon scales to zero and wakes in under a second, and keeps branching for test databases.

## Decision

Host the application on Vercel's free tier and the database on Neon's free PostgreSQL tier in the nearest region.

## Consequences

- + Preview deployments make the acceptance session easy (REQ-015, REQ-017 can be shown on a preview).
- + No server to patch.
- − Free-tier limits on compute hours; the load test for QR-001 must stay within them.
- − Two providers to configure; the database URL is a secret in two places.
- Revisit if the free tiers change, or if QR-001 fails on the deployed system.
