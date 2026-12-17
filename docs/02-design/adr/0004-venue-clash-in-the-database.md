# ADR-0004: Enforce venue clashes in the database

## Status

Accepted, 17 Dec 2026

## Context

REQ-004 holds a venue from submission; REQ-027 requires 30 minutes between events; risk R-02: two submissions in the same second can both pass a read-then-write check in code. Fest week brings up to 25 requests a day for the same few halls.

Alternatives considered:

- A check in code only: simple, but loses the race described in R-02.
- A per-venue advisory lock around the check: works, but every code path must remember to take it.
- An exclusion constraint (chosen): the database refuses the second booking whatever the code path.

## Decision

Store each booking's slot as a tstzrange from the start to 30 minutes after the end, and add an exclusion constraint on (venue_id with =, slot with &&) for active states. The domain layer still checks first, to give a friendly message.

## Consequences

- + No double booking can be written, even under concurrency.
- + The 30-minute gap is part of the stored slot, so it cannot be forgotten.
- − Needs the btree_gist extension, available on the chosen host.
- − The constraint error must be mapped to a field message in the repository.
- Revisit if requests ever span midnight (assumption A3).
