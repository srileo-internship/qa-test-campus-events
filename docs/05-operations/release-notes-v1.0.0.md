# Release notes: v1.0.0

Purpose: what this release does, what it does not, and how to deploy it. Reviewed at gate G6.

## Highlights

Clubs can save event requests as drafts and submit them; a hall is held the moment a request is submitted, with a 30-minute gap, so two clubs can never get the same slot; the notice periods and the hall's seats are checked; department approvers approve their own clubs' requests, security clears late, large or guest events, and shared halls wait for the events office. Clubs can preview a weekly series and save it. This release has no sign-in and no screens yet, so it is not ready for users (see Known issues).

## What is included

- Drafts with the agreed field limits (REQ-002, REQ-026), paging and filters by state and venue (#52).
- Submission with the 7- and 14-day notice and the hall's seats (REQ-003, REQ-005).
- The hall held at submission with the 30-minute gap, enforced by the database (REQ-004, REQ-027, ADR-0004).
- Department approval, sending back with a comment, resubmission (REQ-006, REQ-028, REQ-011 in part).
- Security clearance with the X2 limits (REQ-007); shared venues wait for the events office (REQ-010 in part).
- Weekly series: preview and save as drafts (REQ-029 in part, CR-001).
- `/health` with the deployed commit; automatic deployment after CI with migrations first (#75).

## Known issues

- No sign-in; every API call answers 401 (#51, critical). The release must not go live for users until it is fixed.
- No screens: no form, lists, calendar or request page (#77, #78, #57).
- The events office cannot give the final approval (#58).
- Not built: clearance conditions (REQ-008), edits after approval (REQ-012), cancelling (REQ-014), the calendar (REQ-015), the 30-day feed (REQ-017), submitting a series together (#47).
- The application connects to the database as the owner (#70); refusals are not logged (#71).

## Deployment notes

- Migrations 001 to 003 must be applied; the Deploy workflow does it before switching traffic (runbook: Deploy).
- Variables: `DATABASE_URL`, `AUTH_SECRET`, `APP_BASE_URL`; `COMMIT_SHA` is set by the build. Deploy secrets in the `production` environment (environments.md).
- No one-off steps.

## Verification

- Tag `v1.0.0` points at the commit that merges this release's notes into main; the GitHub release links the CI run on that commit.
- Live address: none. Production is not provisioned (environments.md), and the program owner waived G6's live check for this project.
- The release image built from the tagged commit and run locally answers `/health` with `{"status":"ok","commit":"<tagged commit>"}`; recorded in the GitHub release.
