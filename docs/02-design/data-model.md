# Data model

Purpose: the entities the system stores, how they relate and the rules the database enforces. Reviewed at gate G2.

## Entity diagram

_Every table and every relationship, with the relationship labelled in words. Show primary keys, foreign keys and the columns that matter for the rules. Replace the placeholder below with your own entities; keep it a fenced `mermaid` block._

```mermaid
erDiagram
  USER ||--o{ REQUEST : raises
  REQUEST ||--o{ STATUS_CHANGE : "is tracked by"
  USER ||--o{ STATUS_CHANGE : makes
  USER {
    uuid id PK
    string email
    string role
  }
  REQUEST {
    uuid id PK
    uuid requester_id FK
    string title
    string status
    timestamptz created_at
  }
  STATUS_CHANGE {
    uuid id PK
    uuid request_id FK
    uuid changed_by FK
    string from_status
    string to_status
    timestamptz changed_at
  }
```

## Tables

_One table per entity: column, type, whether it may be null, key or constraint, and a note on its meaning. Name the constraints that protect the data (unique, check, foreign key, not null) rather than relying on the interface._

### Table name

| Column | Type | Null | Key or constraint | Notes |
| ------ | ---- | ---- | ----------------- | ----- |
| id     | uuid | No   | Primary key       |       |

## Workflow states

_The states of your main workflow, the allowed transitions and who may make each one. A state diagram (`stateDiagram-v2` in Mermaid) works well here. Every transition the interface offers must also be checked on the server._

## Migrations and seed data

_How the schema is created and changed (migration files and the command that runs them), and how synthetic test data is loaded. Never use real people's data: use invented values such as `member1@example.test`._
