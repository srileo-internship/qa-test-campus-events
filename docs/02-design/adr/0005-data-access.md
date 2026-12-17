# ADR-0005: Plain SQL through a repository instead of an ORM

## Status

Accepted, 17 Dec 2026

## Context

The model needs an exclusion constraint, ranges and an append-only history (ADR-0004, QR-006); the template already includes node-postgres; one developer, two sprints.

Alternatives considered:

- Prisma: generated types and migrations, but ranges and exclusion constraints need raw SQL anyway, and it adds a code generator to the pipeline.
- Drizzle: typed SQL, lighter than Prisma; reasonable, but one more library to learn in sprint 1.
- Plain SQL with pg (chosen): no new dependency, full PostgreSQL features, SQL injection avoided by parameters only.

## Decision

Write SQL in one repository module per aggregate, using node-postgres with parameterised queries and explicit transactions; migrations are numbered SQL files.

## Consequences

- + Every PostgreSQL feature available.
- + No extra build step.
- − Row-to-type mapping is written by hand and needs tests.
- Revisit if the repository grows past a few hundred lines per module.
