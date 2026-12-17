# Security design

Purpose: what in this system is worth protecting, from whom, and how the design protects it. Reviewed at gate G2; the security checklist in phase 4 verifies it.

## Assets

_What an attacker would want or could damage: accounts, records of other users, the workflow's decisions, the database, secrets. Say who owns each asset._

## Roles and access

_A table of each role and what it may read, create, change and delete. Access is checked on the server for every request and denied by default. Say how authentication works and which library provides it._

## Trust boundaries

_Where data crosses from less trusted to more trusted parts: browser to server, server to database, your application to any external service. Mark them on a copy of the container diagram or list them._

## Threats and mitigations

_Threats specific to this system, not a generic list. Use STRIDE (spoofing, tampering, repudiation, information disclosure, denial of service, elevation of privilege) to find them. For each: where it applies, the mitigation in the design, and how you will verify it (a test, a check, a scan)._

| ID   | Threat | Where | Mitigation | Verified by |
| ---- | ------ | ----- | ---------- | ----------- |
| T-01 |        |       |            |             |

## Input validation

_Where input enters the system, how each entry point validates it on the server (schema, types, lengths, allowed values) and how errors are returned without leaking details._

## Secrets and configuration

_Which secrets the system needs, where each lives in development and production, and how they are rotated. No secret is ever committed; `.env.example` lists names and placeholders only._

## Logging

_What is logged (failed sign-ins, refused requests, state changes) and what is never logged (passwords, tokens, personal data)._
