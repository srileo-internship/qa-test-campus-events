# Data model

Purpose: every table, column and constraint, and the workflow states, matching the API contract. Reviewed at gate G2.

## Entity diagram

```mermaid
erDiagram
  DEPARTMENT ||--o{ CLUB : has
  DEPARTMENT ||--o{ APP_USER : "approvers belong to"
  CLUB ||--o{ APP_USER : "organisers belong to"
  CLUB ||--o{ EVENT_REQUEST : submits
  VENUE ||--o{ EVENT_REQUEST : "booked for"
  VENUE ||--o{ VENUE_BLOCK : "blocked by"
  EVENT_REQUEST ||--o{ REQUEST_EQUIPMENT : asks
  EVENT_REQUEST ||--o{ REQUEST_EVENT : "history of"
  APP_USER ||--o{ REQUEST_EVENT : "acts in"
  APP_USER ||--o{ NOTIFICATION : receives
```

## Tables

### department

| Column | Type | Null | Key or constraint | Notes |
| ------ | ---- | ---- | ----------------- | ----- |
| id | uuid | No | Primary key | |
| code | text | No | Unique, one of CSE, ECE, MECH, CIVIL | |
| name | text | No | | |

### club

| Column | Type | Null | Key or constraint | Notes |
| ------ | ---- | ---- | ----------------- | ----- |
| id | uuid | No | Primary key | |
| department_id | uuid | No | Foreign key department.id | Each club belongs to one department (REQ-001) |
| name | text | No | Unique | |

### app_user

| Column | Type | Null | Key or constraint | Notes |
| ------ | ---- | ---- | ----------------- | ----- |
| id | uuid | No | Primary key | |
| email | text | No | Unique; check: ends with @netravati.example | REQ-001 |
| role | text | No | Check: organiser, department_approver, security, events_office | |
| club_id | uuid | Yes | Foreign key club.id; required when role = organiser | |
| department_id | uuid | Yes | Foreign key department.id; required when role = department_approver | |

### venue

| Column | Type | Null | Key or constraint | Notes |
| ------ | ---- | ---- | ----------------- | ----- |
| id | uuid | No | Primary key | |
| name | text | No | Unique | 8 venues seeded (REQ-025) |
| kind | text | No | Check: shared, department_classroom | Shared venues need the events office (REQ-010) |
| department_id | uuid | Yes | Foreign key department.id; set for classrooms | |
| seats | integer | No | Check: > 0 | REQ-005 |
| stage_lighting | boolean | No | Default false | Only the Main Auditorium (REQ-023) |

### venue_block

| Column | Type | Null | Key or constraint | Notes |
| ------ | ---- | ---- | ----------------- | ----- |
| id | uuid | No | Primary key | |
| venue_id | uuid | No | Foreign key venue.id | REQ-024 |
| during | daterange | No | | Inclusive dates |
| reason | text | No | Check: length 5 to 300 | |
| created_by | uuid | No | Foreign key app_user.id | Events office only |

### event_request

| Column | Type | Null | Key or constraint | Notes |
| ------ | ---- | ---- | ----------------- | ----- |
| id | uuid | No | Primary key | |
| club_id | uuid | No | Foreign key club.id | |
| venue_id | uuid | No | Foreign key venue.id | |
| title | text | No | Check: length 5 to 100 | REQ-026 |
| description | text | No | Check: length 50 to 1000 | REQ-026 |
| event_date | date | No | | |
| starts_at | time | No | Check: between 07:00 and 22:00 | |
| ends_at | time | No | Check: ends_at > starts_at and <= 22:00 | |
| slot | tstzrange | Yes (set at submission) | Exclusion constraint (venue_id with =, slot with &&) where state is active | Slot is the event time plus 30 minutes after the end (REQ-004, REQ-027) |
| attendance | integer | No | Check: >= 1 | Capacity checked against venue.seats (REQ-005) |
| outside_guests | integer | No | Check: >= 0 | |
| coordinator_email | text | Yes | Check: ends with @netravati.example | Required when security clearance is needed (REQ-009) |
| state | text | No | Check: one of the workflow states below | |
| needs_security | boolean | No | Computed on every save: ends after 20:00, guests > 0 or attendance > 200 | REQ-007 |
| security_conditions | text | Yes | | REQ-008 |
| late_cancellation | boolean | No | Default false | REQ-014 |
| created_by | uuid | No | Foreign key app_user.id | The organiser who created it (added in sprint 1 for the history) |
| copied_from | uuid | Yes | Foreign key event_request.id | REQ-013 |
| created_at, updated_at | timestamptz | No | | |

### event_series

| Column | Type | Null | Key or constraint | Notes |
| ------ | ---- | ---- | ----------------- | ----- |
| id | uuid | No | Primary key | CR-001, REQ-029 |
| club_id | uuid | No | Foreign key club.id | |
| created_by | uuid | No | Foreign key app_user.id | |
| weeks | integer | No | Check: 2 to 8 | Weeks asked for, including skipped ones |
| created_at | timestamptz | No | | |

`event_request` gains `series_id` (uuid, foreign key event_series.id) and `week_no` (integer, 1 to 8), both set or both null, unique together. Each week is an ordinary request, so its slot, history and state work unchanged.

### request_equipment

| Column | Type | Null | Key or constraint | Notes |
| ------ | ---- | ---- | ----------------- | ----- |
| request_id | uuid | No | Primary key part; foreign key event_request.id | |
| item | text | No | Primary key part; check: projector, microphone, stage_lighting | REQ-023 |
| quantity | integer | No | Check: microphone 1 to 4, others 1 | |

### request_event

| Column | Type | Null | Key or constraint | Notes |
| ------ | ---- | ---- | ----------------- | ----- |
| id | bigint | No | Primary key (identity) | Append-only history (QR-006) |
| request_id | uuid | No | Foreign key event_request.id | |
| actor_id | uuid | No | Foreign key app_user.id | |
| from_state | text | Yes | | |
| to_state | text | No | | |
| comment | text | Yes | Check: rejection reason length >= 20 | REQ-013, REQ-028 |
| on_behalf_of_department | boolean | No | Default false | REQ-020 |
| at | timestamptz | No | Index with request_id | |

### notification

| Column | Type | Null | Key or constraint | Notes |
| ------ | ---- | ---- | ----------------- | ----- |
| id | uuid | No | Primary key | REQ-018 |
| user_id | uuid | No | Foreign key app_user.id | |
| request_id | uuid | No | Foreign key event_request.id | |
| message | text | No | | |
| emailed_at | timestamptz | Yes | | Retried by the daily job when null |
| read_at | timestamptz | Yes | | |

## Workflow states

`draft`, `submitted`, `department_approved`, `security_cleared`, `approved`, `changes_requested`, `rejected`, `cancelled`. Active states for the venue exclusion constraint and the per-club limit: `submitted`, `department_approved`, `security_cleared`, `approved`, `changes_requested`. The constraint in `002_venue_slot.sql` lists them literally, so a change to the states needs a migration that replaces the constraint in the same pull request. The slot is set at submission; an edit of the date, time or venue (REQ-012) must clear or recompute it in the same transaction. The allowed transitions are listed in `srs.md` (Workflow states) and enforced only in the domain layer's `transition()` function.

## Migrations and seed data

Numbered SQL migrations in `db/migrations/` run on deploy with `npm run db:migrate` (`scripts/migrate.mjs`, which records each file in `schema_migrations` and takes an advisory lock so two runners cannot apply the same file), never edited after merging. Sprint 1 adds the tables in the order the stories need them: `001_requests.sql` (#5), then `002_venue_slot.sql` with the slot and its exclusion constraint (#7). Sprint 2 adds `003_event_series.sql` for CR-001. The slot is set when a request is submitted, from the start to the end plus 30 minutes, in India Standard Time. The seed creates the 4 departments, the 8 venues with their seats, and synthetic users and clubs for tests; no real personal data.
