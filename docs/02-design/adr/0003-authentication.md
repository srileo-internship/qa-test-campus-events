# ADR-0003: Sign-in with Google restricted to the college domain

## Status

Accepted, 17 Dec 2026

## Context

REQ-001: only addresses ending in @netravati.example may sign in, with four roles. The college already uses Google accounts on that domain (assumption to confirm, A7). Storing passwords would add risk (security.md T-05) and work.

Alternatives considered:

- Own email and password accounts: full control, but password storage, reset emails and brute-force protection all become our problem.
- Email magic links: no passwords, but depends on the email service limit (assumption A5) for every sign-in, including in fest week.
- Google with a domain check (chosen): no passwords stored, the college already manages the accounts.

## Decision

Use Auth.js with the Google provider, reject any account whose verified email is not on @netravati.example, and keep roles in our own app_user table assigned by the events office.

## Consequences

- + No passwords to protect.
- + Roles stay under the events office's control.
- − Depends on the college's Google accounts; if staff use another provider, sign-in must change.
- Revisit if assumption A7 turns out false.
