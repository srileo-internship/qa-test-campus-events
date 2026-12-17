-- Sprint 1: the tables a draft request needs (data-model.md). Never edit after merging; add 002, 003 …
create extension if not exists pgcrypto;

create table department (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code in ('CSE', 'ECE', 'MECH', 'CIVIL')),
  name text not null
);

create table club (
  id uuid primary key default gen_random_uuid(),
  department_id uuid not null references department (id),
  name text not null unique
);

create table app_user (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (lower(email) like '%@netravati.example'),
  role text not null check (role in ('organiser', 'department_approver', 'security', 'events_office')),
  club_id uuid references club (id),
  department_id uuid references department (id),
  check (role <> 'organiser' or club_id is not null),
  check (role <> 'department_approver' or department_id is not null)
);

create table venue (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  kind text not null check (kind in ('shared', 'department_classroom')),
  department_id uuid references department (id),
  seats integer not null check (seats > 0),
  stage_lighting boolean not null default false
);

create table event_request (
  id uuid primary key default gen_random_uuid(),
  club_id uuid not null references club (id),
  venue_id uuid not null references venue (id),
  title text not null check (char_length(title) between 5 and 100),
  description text not null check (char_length(description) between 50 and 1000),
  event_date date not null,
  starts_at time not null check (starts_at between '07:00' and '22:00'),
  ends_at time not null check (ends_at <= '22:00' and ends_at > starts_at),
  attendance integer not null check (attendance >= 1),
  outside_guests integer not null check (outside_guests >= 0),
  coordinator_email text check (coordinator_email is null or lower(coordinator_email) like '%@netravati.example'),
  state text not null default 'draft'
    check (state in ('draft', 'submitted', 'department_approved', 'security_cleared', 'approved', 'changes_requested', 'rejected', 'cancelled')),
  created_by uuid not null references app_user (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index event_request_club_idx on event_request (club_id, created_at desc);

-- History (QR-006): every change of state, who made it and when. The application only inserts
-- here; enforcing append-only in the database is planned with the retention job (sprint 2).
create table request_event (
  id bigint generated always as identity primary key,
  request_id uuid not null references event_request (id),
  actor_id uuid not null references app_user (id),
  from_state text,
  to_state text not null,
  comment text,
  at timestamptz not null default now()
);
create index request_event_request_idx on request_event (request_id, at);
