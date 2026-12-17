# Sprint 2 review

Purpose: what the sprint delivered against its plan, how the change request went, what the reviews changed and what to do differently. Reviewed at gate G4.

## Goal outcome

Mostly met. Approvers can approve (department), send back with a comment and clear (security); a club can preview a weekly series and save it as drafts (CR-001, first slice). Submitting and approving a whole series together is proposed for sprint 3 and still needs the client's agreement.

## Delivered

| Issue | Requirement | Pull request | Estimate (h) | Actual (h) | Note |
| ----- | ----------- | ------------ | ------------ | ---------- | ---- |
| #9 | REQ-006 | #44 | 7 | 9 | The transition schema from the sprint 1 review; another department's classroom found in review |
| #33 | REQ-028 | #45 | 5 | 4 | Comments counted in characters, not UTF-16 units, after review |
| #10 | REQ-007 | #46 | 6 | 5 | Both sides of each security limit tested after review |
| #49 (CR-001) | REQ-029 | #48 | 19 (whole CR) | 14 (first slice) | Preview and creation; five review rounds |
| | Total | | 37 | 32 | |

## Not delivered

- Submitting and approving a series together (#47): proposed for sprint 3, not yet agreed with the client.
- The series screens: the API accepts a series, but the Request form's "Repeat weekly" option and week list (ui.md) come in sprint 3, with the form itself.
- List filters by state and venue (the gap found at G3): not started in sprint 2; fixed during testing (#52, #59).
- Moved out by the change request, as CR-001-impact.md agreed: sign-in (REQ-001) and the next-day list (REQ-022).

## Change request against its estimate

The impact analysis estimated 19 hours for all of CR-001. The first slice took 14: 5 for the migration and repository, 4 for the dates and preview, 5 for review rounds, most of them about tests (every holding state, the notice boundary) and one about the record itself. The remaining slice (submit and approve together, about 6 hours) is in #47. The estimate held; the split did not, which is why it is now a proposal for the client.

## Review feedback

- #44: another department's classroom was approved outright. Changed: only the club's own classroom skips the events office (X1).
- #44: the joined query built its column list with a regular expression. Changed: an explicit list.
- #45: the comment limit counted UTF-16 units, so 1,000 emoji were refused. Changed: code points.
- #45: the shared check changed the approve refusal's wording. Changed: each action keeps its own verb.
- #46: only one side of each security limit was tested. Changed: 20:01, one guest and 201 people each tested.
- #48: I rewrote the client's agreed impact record on my own. Changed back; the split is now a separate, unagreed proposal. The reviewer was right: an agreed record is not mine to edit.
- #48: the preview's holding states were a second copy of the constraint's. Changed: one named list, and a database test that compares it with the constraint's definition.
- #48: a skipped week above the series length was silently ignored. Changed: refused with a message.

## Retrospective

- Keep: one schema at the boundary for every action; it made #45 and #46 small.
- Change: answer every review comment before requesting again. In #48 my answers did not save and the reviewer worked from the diff alone; I lost a round.
- Change: do not edit a record the client agreed. Write a proposal next to it and ask.
- Try: write the "other side" of every boundary test at the same time as the first side; three reviews this sprint asked for it.
