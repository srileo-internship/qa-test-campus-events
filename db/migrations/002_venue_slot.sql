-- Sprint 1, #7 (REQ-004, REQ-027, ADR-0004): a submitted request holds its venue and time. The slot
-- runs from the start to 30 minutes after the end, so the gap the estate office needs between two
-- events is part of what the exclusion constraint compares. Times are India Standard Time (A3).
-- btree_gist must be installable by the deploy role (it is on the chosen host); otherwise an
-- administrator installs it before this migration runs.
create extension if not exists btree_gist;

-- No backfill: there are no active requests before this migration. A later migration that runs
-- against real data must set the slot of every active request before relying on it.
alter table event_request add column slot tstzrange;

-- Only active requests hold the venue; a rejected, cancelled or draft request frees it at once.
-- This list must change with the workflow's states; the source of truth is srs.md (Workflow states)
-- and RequestState in src/lib/requests/repository.ts. data-model.md records the same rule.
alter table event_request add constraint event_request_no_overlap
  exclude using gist (venue_id with =, slot with &&)
  where (state in ('submitted', 'department_approved', 'security_cleared', 'approved', 'changes_requested'));
