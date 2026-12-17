# Software requirements specification

Purpose: what the system must do and how well, agreed with the client and testable. Reviewed at gate G1 and used by every gate after it.

## Purpose

_Two or three sentences: the problem the client has today, who suffers from it, and what the system will change. Name the client organisation from the brief. Do not describe technology here._

## Scope

_What the first release covers, as a short list of capabilities ("members can reserve a book", "staff can close a request"). A strong scope is specific enough that a stranger could say whether a feature is in or out._

## Stakeholders

_A table of each stakeholder from the brief and the interviews: name or role, what they need from the system, and how much influence they have on decisions. Include people who are affected but never use the system._

| Stakeholder | Role | What they need | Influence |
| ----------- | ---- | -------------- | --------- |
|             |      |                |           |

## User stories

_One entry per story, numbered REQ-001, REQ-002 … in the format below. Each story names a real role, an action and the reason. Acceptance criteria are conditions the client can check, in Given, When, Then form, including at least one case that must be refused. Mark the priority agreed with the client (must, should or could) and create one story issue per entry with the same ID. Replace the example below with your own stories._

REQ-001 · As a …, I want …, so that …

Priority: must

Acceptance criteria:

- Given …, when …, then …
- Given …, when …, then … (a case that must be refused)

## Quality requirements

_How well the system must work, each with a number and a way to measure it: response time, peak load, availability, data retention, accessibility level, supported devices. Number them QR-001, QR-002 … "Fast" is not a requirement; "the search page answers within one second for 50 simultaneous users, measured with …" is._

## Constraints

_Limits you did not choose: the reference stack, a free hosting tier, a fixed end date, one developer, rules the client must follow. Say where each constraint comes from._

## Assumptions

_What you believe but have not confirmed. For each assumption, say how you will check it and what changes if it is wrong. The weakest assumption is the one the review conversation will ask about._

## Exclusions

_What the first release will not do, each with a short reason ("payments: the client collects fines at the desk"). Clear exclusions protect you from scope creep and show the client what to expect._

## Glossary

_Terms from the client's world and from this document, each with a one-line meaning, so that you and the client use words the same way._

| Term | Meaning |
| ---- | ------- |
|      |         |
