# ADR-001: Record architecture decisions

## Status

Accepted

## Context

This project is designed and built by one person in a few weeks and reviewed by people who were not there when the decisions were made. Reviewers, the client and any developer who takes over will ask why the system is built the way it is. Answers held in memory or in chat messages are lost, and a decision that nobody can explain tends to be reversed by accident.

Options considered:

1. **No written record.** No effort now, but every "why" has to be reconstructed from the code, and alternatives that were rejected get proposed again.
2. **Comments in the code.** Close to the code they explain, but a decision that spans several files, the database and the hosting has no single home.
3. **A shared document or wiki outside the repository.** Easy to edit, but it is not versioned with the code, is not reviewed in pull requests, and the review board reads only the repository.
4. **Architecture decision records in the repository.** One short Markdown file per decision, versioned and reviewed like code.

## Decision

Record every architecturally significant decision as an architecture decision record (ADR) in `docs/02-design/adr/`, one file per decision, numbered in order, with the headings Status, Context, Decision and Consequences.

A decision is significant when it is expensive to reverse or shapes several parts of the system: the choice of a library for authentication, how sessions are stored, how the database schema is migrated, where validation happens, how the application is hosted.

An accepted record is not edited to change its meaning. A changed decision gets a new record, and the old record's status becomes "Superseded by ADR-NNN".

## Consequences

- Each significant decision has one place that explains it, which reviewers and a future maintainer can find from `architecture.md`.
- Rejected alternatives are written down with their reasons, so they are not proposed again without new information.
- Writing a record takes time, roughly half an hour each. Small, easily reversed choices do not get one.
- A departure from the design during implementation needs a new record, which makes the change visible in review rather than hiding it in the code.
