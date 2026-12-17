-- Sprint 1, #7 (REQ-004, REQ-027, ADR-0004): a submitted request holds its venue and time. The slot
-- runs from the start to 30 minutes after the end, so the gap the estate office needs between two
-- events is part of what the exclusion constraint compares. Times are India Standard Time (A3).
create extension if not exists btree_gist;

alter table event_request add column slot tstzrange;

-- Only active requests hold the venue; a rejected, cancelled or draft request frees it at once.
alter table event_request add constraint event_request_no_overlap
  exclude using gist (venue_id with =, slot with &&)
  where (state in ('submitted', 'department_approved', 'security_cleared', 'approved', 'changes_requested'));
