-- Sprint 2, CR-001 (REQ-029): a weekly series is up to 8 ordinary requests that share a series id.
-- Each week keeps its own slot, history and state, so the exclusion constraint and the workflow
-- apply unchanged. New file; 001 and 002 are never edited.
create table event_series (
  id uuid primary key default gen_random_uuid(),
  club_id uuid not null references club (id),
  created_by uuid not null references app_user (id),
  weeks integer not null check (weeks between 2 and 8),
  created_at timestamptz not null default now()
);

alter table event_request add column series_id uuid references event_series (id);
alter table event_request add column week_no integer check (week_no between 1 and 8);
alter table event_request add constraint event_request_series_week check ((series_id is null) = (week_no is null));
create unique index event_request_series_week_idx on event_request (series_id, week_no) where series_id is not null;
