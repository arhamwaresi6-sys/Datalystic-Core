# Entity relationship diagram

![ER diagram](er-diagram.svg)

The Mermaid source is in [`er-diagram.mmd`](er-diagram.mmd). GitHub renders it directly:

```mermaid
erDiagram
  AUTH_USERS ||--|| PROFILES : "extends"
  PROFILES ||--o{ MEMBER_ROLES : "holds"
  ROLES ||--o{ MEMBER_ROLES : "granted as"
  ROLES ||--o{ ROLE_PERMISSIONS : "includes"
  PERMISSIONS ||--o{ ROLE_PERMISSIONS : "granted by"
  PROFILES ||--o{ MEMBERSHIP_APPLICATIONS : "applies"
  PROFILES ||--o{ TEAM_MEMBERSHIPS : "joins"
  TEAMS ||--o{ TEAM_MEMBERSHIPS : "has"
  TEAMS ||--o{ ACTIVITIES : "runs"
  ACTIVITIES ||--o{ MILESTONES : "tracks"
  ACTIVITIES ||--o{ ACTIVITY_PARTICIPANTS : "includes"
  ACTIVITIES ||--o{ ATTENDANCE : "records"
  PROFILES ||--o{ ATTENDANCE : "attends"
  TEAMS ||--o{ TASKS : "owns"
  ACTIVITIES ||--o{ TASKS : "groups"
  TASKS ||--o{ TASK_ASSIGNMENTS : "assigned via"
  PROFILES ||--o{ TASK_ASSIGNMENTS : "works on"
  TASK_ASSIGNMENTS ||--o{ SUBMISSIONS : "versions"
  SUBMISSIONS ||--o{ REVIEW_ASSIGNMENTS : "routed to"
  PROFILES ||--o{ REVIEW_ASSIGNMENTS : "reviews"
  SUBMISSIONS ||--o{ EVALUATIONS : "scored by"
  PROFILES ||--o{ POINT_LEDGER : "earns"
  TASKS ||--o{ POINT_LEDGER : "rewards"
  POINT_LEDGER ||--o{ POINT_LEDGER : "adjusted / appealed by"
  PROFILES ||--o{ ARTICLES : "authors"
  PROFILES ||--o{ GOVERNANCE_DOCUMENTS : "maintains"
  BADGES ||--o{ MEMBER_BADGES : "awarded as"
  PROFILES ||--o{ MEMBER_BADGES : "earns"
  PROFILES ||--o{ NOTIFICATIONS : "receives"

  PROFILES {
    uuid id PK "= auth.users.id"
    citext email UK
    text full_name
    citext handle UK
    member_status status
    membership_category membership_category
    boolean is_public
    timestamptz joined_at
  }
  ROLES {
    text key PK
    smallint rank UK
  }
  PERMISSIONS {
    text key PK
  }
  ROLE_PERMISSIONS {
    text role_key PK,FK
    text permission_key PK,FK
  }
  MEMBER_ROLES {
    uuid member_id PK,FK
    text role_key PK,FK
    uuid granted_by FK
  }
  MEMBERSHIP_APPLICATIONS {
    uuid id PK
    uuid applicant_id FK
    application_status status
    text motivation
    uuid reviewed_by FK
  }
  TEAMS {
    uuid id PK
    citext slug UK
    text name
    boolean is_active
  }
  TEAM_MEMBERSHIPS {
    uuid team_id PK,FK
    uuid member_id PK,FK
    team_role team_role
  }
  ACTIVITIES {
    uuid id PK
    citext slug UK
    activity_kind kind
    activity_status status
    uuid team_id FK
    timestamptz starts_at
    boolean is_public
  }
  MILESTONES {
    uuid id PK
    uuid activity_id FK
    date due_date
    timestamptz completed_at
  }
  ACTIVITY_PARTICIPANTS {
    uuid activity_id PK,FK
    uuid member_id PK,FK
  }
  ATTENDANCE {
    uuid activity_id PK,FK
    uuid member_id PK,FK
    attendance_status status
  }
  TASKS {
    uuid id PK
    uuid team_id FK
    uuid activity_id FK
    task_priority priority
    task_status status
    int points
    timestamptz due_at
  }
  TASK_ASSIGNMENTS {
    uuid id PK
    uuid task_id FK
    uuid member_id FK
    assignment_status status
    uuid reviewed_by FK "≠ member_id"
  }
  SUBMISSIONS {
    uuid id PK
    uuid assignment_id FK
    smallint version
    text storage_path
  }
  REVIEW_ASSIGNMENTS {
    uuid submission_id PK,FK
    uuid reviewer_id PK,FK
  }
  EVALUATIONS {
    uuid id PK
    uuid submission_id FK
    uuid reviewer_id FK
    numeric score
    review_decision decision
  }
  POINT_LEDGER {
    uuid id PK
    uuid member_id FK
    int points "non-zero"
    ledger_source source
    ledger_status status
    uuid parent_entry_id FK
    uuid requested_by FK
    uuid reviewed_by FK "≠ member_id"
  }
  ARTICLES {
    uuid id PK
    citext slug UK
    content_status status
    uuid author_id FK
    timestamptz published_at
  }
  GOVERNANCE_DOCUMENTS {
    uuid id PK
    citext slug UK
    text version
    content_status status
  }
  BADGES {
    uuid id PK
    text key UK
  }
  MEMBER_BADGES {
    uuid member_id PK,FK
    uuid badge_id PK,FK
    uuid awarded_by FK
  }
  NOTIFICATIONS {
    uuid id PK
    uuid recipient_id FK
    text kind
    timestamptz read_at
  }
  AUDIT_LOGS {
    bigint id PK
    uuid actor_id
    text action
    text entity_type
    jsonb details
  }
  CONTACT_MESSAGES {
    uuid id PK
    text email
    message_status status
  }
  SITE_SETTINGS {
    text key PK
    jsonb value
  }
```

## Notes

- `profiles.id` is the same UUID as `auth.users.id`, and a trigger creates the profile on sign-up.
- Roles are many-to-many (`member_roles`), and permissions hang off roles (`role_permissions`), so a person can be both a Reviewer and a Team Coordinator.
- `point_ledger.parent_entry_id` links adjustments and appeals to the entry they amend. The ledger is append-only.
- `audit_logs.actor_id` has no foreign key on purpose, so the audit trail survives member deletion.
- Phase 2 tables (`submissions`, `review_assignments`, `evaluations`, `attendance`, `member_badges`) already have RLS policies; submission file access is covered by the storage tests.
