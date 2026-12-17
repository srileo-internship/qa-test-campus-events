# Architecture

Purpose: how the system is built, at two levels of detail, and why it meets the requirements. Reviewed at gate G2.

## Overview

_One paragraph: what the system does, its main parts and how they talk to each other. Name the reference stack (Next.js, Node.js, PostgreSQL) and the hosting you plan to use. Link the decision records that shaped the design._

## Context diagram

_The system as one box, the people who use it (one node per role) and the external systems it talks to. Label every arrow with what flows along it. Replace the placeholder below; keep it a fenced `mermaid` block so the automatic checks can parse it._

```mermaid
flowchart LR
  roleA([Role A, for example a member]) -->|uses| system[Your system]
  roleB([Role B, for example staff]) -->|manages| system
  system -->|sends notifications| external[External system, only if the brief needs one]
```

## Container diagram

_The deployable parts inside the system and the protocols between them: the browser, the Next.js application (pages, route handlers, server-side logic), PostgreSQL and anything else you run. Show where each part is hosted. Replace the placeholder below._

```mermaid
flowchart LR
  browser([Web browser]) -->|HTTPS| app
  subgraph host[Application host]
    app[Next.js application: pages, route handlers, server logic]
  end
  app -->|SQL over TLS| db[(PostgreSQL: application data)]
```

## Request walkthrough

_Follow one important request from the click to the database and back: which component receives it, where the role is checked, where input is validated, which tables are read or written, what is returned. A strong walkthrough lets a reader find the code for each step._

## How the design meets the quality requirements

_For each quality requirement in `srs.md` (QR-001 …), the design decision that meets it and how you will measure it. If one cannot be met on a free tier, say so and record the trade-off in a decision record._

## Deployment

_Where each container runs (application host, database host), how a commit on `main` reaches production, and how configuration and secrets are supplied. Details belong in `docs/05-operations/environments.md`; this section gives the picture._

## Decisions

_A list of links to the decision records in `adr/` with one line each on what they decided._
