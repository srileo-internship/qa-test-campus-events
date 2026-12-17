# Traceability

Purpose: proof that every requirement is designed, built and tested, and a quick way to find the ones that are not. Started at gate G2 and extended until handover.

## Requirements to design, code and tests

_One row per requirement ID from `srs.md` (REQ-… and QR-…), every must-have included. Planned sprint says when you will build it (sprint 1, sprint 2 or not planned, with the reason); Design names the endpoint, table, screen or decision record that delivers it; Code names the files once they exist; Test names the test case IDs from `docs/04-testing/test-plan.md`. An empty cell with a reason ("deferred to sprint 2, see #40") is honest; an empty cell you never noticed is a finding. Replace the example row._

| Requirement           | Planned sprint | Design                     | Code | Test |
| --------------------- | -------------- | -------------------------- | ---- | ---- |
| REQ-001 Short summary | Sprint 1       | Endpoint, table or ADR-NNN |      |      |

## Gaps

_Requirements that are not yet designed, built or tested, with the reason and the issue that tracks each. If there are none, say so._
