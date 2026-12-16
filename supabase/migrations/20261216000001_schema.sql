-- =============================================================================
-- DATALYSTIC CORE — 0001 Schema
-- Normalized PostgreSQL schema: types, tables, constraints, indexes.
-- Access control (RLS), functions and triggers live in later migrations.
-- =============================================================================

create extension if not exists pgcrypto with schema extensions;
create extension if not exists citext with schema extensions;

-- -----------------------------------------------------------------------------
-- Enumerated types
-- -----------------------------------------------------------------------------
create type public.member_status       as enum ('pending', 'active', 'suspended', 'alumni');
create type public.membership_category as enum ('student', 'professional', 'researcher', 'honorary');
create type public.team_role           as enum ('member', 'coordinator');
create type public.activity_kind       as enum ('workshop', 'project', 'seminar', 'competition', 'study_group', 'hackathon', 'event');
create type public.activity_status     as enum ('draft', 'planned', 'active', 'completed', 'archived');
create type public.task_priority       as enum ('low', 'medium', 'high', 'critical');
create type public.task_status         as enum ('open', 'in_progress', 'completed', 'cancelled');
create type public.assignment_status   as enum ('assigned', 'in_progress', 'submitted', 'changes_requested', 'approved');
create type public.review_decision     as enum ('approved', 'changes_requested', 'rejected');
create type public.ledger_status       as enum ('pending', 'approved', 'rejected');
create type public.ledger_source       as enum ('task', 'activity', 'claim', 'manual', 'adjustment', 'appeal');
create type public.content_status      as enum ('draft', 'published', 'archived');
create type public.application_status  as enum ('pending', 'approved', 'rejected', 'waitlisted');
create type public.attendance_status   as enum ('registered', 'present', 'absent', 'excused');
create type public.message_status      as enum ('new', 'read', 'archived');

-- -----------------------------------------------------------------------------
-- Shared trigger: keep updated_at current
-- -----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- Roles & permissions (RBAC)
-- -----------------------------------------------------------------------------
create table public.roles (
  key         text primary key check (key ~ '^[a-z_]{2,40}$'),
  name        text not null,
  description text not null default '',
  rank        smallint not null unique,          -- higher = more authority
  created_at  timestamptz not null default now()
);

create table public.permissions (
  key         text primary key check (key ~ '^[a-z_]+\.[a-z_]+$'),
  description text not null default '',
  created_at  timestamptz not null default now()
);

create table public.role_permissions (
  role_key       text not null references public.roles (key) on delete cascade,
  permission_key text not null references public.permissions (key) on delete cascade,
  primary key (role_key, permission_key)
);

-- -----------------------------------------------------------------------------
-- Members (profiles extend auth.users one-to-one)
-- -----------------------------------------------------------------------------
create table public.profiles (
  id                  uuid primary key references auth.users (id) on delete cascade,
  email               extensions.citext not null unique,
  full_name           text not null default '' check (char_length(full_name) <= 120),
  handle              extensions.citext unique check (handle ~ '^[a-z0-9][a-z0-9_-]{2,31}$'),
  headline            text not null default '' check (char_length(headline) <= 160),
  bio                 text not null default '' check (char_length(bio) <= 4000),
  avatar_path         text,
  location            text not null default '' check (char_length(location) <= 120),
  expertise           text[] not null default '{}' check (cardinality(expertise) <= 12),
  website_url         text check (website_url ~* '^https?://'),
  github_url          text check (github_url ~* '^https?://'),
  linkedin_url        text check (linkedin_url ~* '^https?://'),
  status              public.member_status not null default 'pending',
  membership_category public.membership_category not null default 'student',
  is_public           boolean not null default false,
  joined_at           timestamptz,                -- set when membership approved
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);
create index profiles_status_idx on public.profiles (status);
create index profiles_public_idx on public.profiles (is_public) where is_public;
create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

create table public.member_roles (
  member_id  uuid not null references public.profiles (id) on delete cascade,
  role_key   text not null references public.roles (key) on delete restrict,
  granted_by uuid references public.profiles (id) on delete set null,
  granted_at timestamptz not null default now(),
  primary key (member_id, role_key)
);
create index member_roles_role_idx on public.member_roles (role_key);

-- -----------------------------------------------------------------------------
-- Membership applications
-- -----------------------------------------------------------------------------
create table public.membership_applications (
  id                  uuid primary key default extensions.gen_random_uuid(),
  applicant_id        uuid not null references public.profiles (id) on delete cascade,
  full_name           text not null check (char_length(full_name) between 2 and 120),
  affiliation         text not null default '' check (char_length(affiliation) <= 160),
  membership_category public.membership_category not null default 'student',
  experience_level    text not null check (experience_level in ('beginner', 'intermediate', 'advanced', 'expert')),
  interests           text[] not null default '{}' check (cardinality(interests) <= 12),
  motivation          text not null check (char_length(motivation) between 50 and 3000),
  portfolio_url       text check (portfolio_url ~* '^https?://'),
  status              public.application_status not null default 'pending',
  reviewed_by         uuid references public.profiles (id) on delete set null,
  reviewed_at         timestamptz,
  review_note         text check (char_length(review_note) <= 2000),
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  constraint applications_review_consistency check (
    (status = 'pending' and reviewed_at is null) or (status <> 'pending' and reviewed_at is not null)
  ),
  constraint applications_no_self_review check (reviewed_by is null or reviewed_by <> applicant_id)
);
-- one open application per person
create unique index applications_one_pending_idx on public.membership_applications (applicant_id)
  where status in ('pending', 'waitlisted');
create index applications_status_idx on public.membership_applications (status, created_at desc);
create trigger applications_updated_at before update on public.membership_applications
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- Teams
-- -----------------------------------------------------------------------------
create table public.teams (
  id          uuid primary key default extensions.gen_random_uuid(),
  slug        extensions.citext not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name        text not null check (char_length(name) between 2 and 80),
  summary     text not null default '' check (char_length(summary) <= 280),
  description text not null default '' check (char_length(description) <= 4000),
  focus_area  text not null default '' check (char_length(focus_area) <= 80),
  is_active   boolean not null default true,
  created_by  uuid references public.profiles (id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create trigger teams_updated_at before update on public.teams
  for each row execute function public.set_updated_at();

create table public.team_memberships (
  team_id   uuid not null references public.teams (id) on delete cascade,
  member_id uuid not null references public.profiles (id) on delete cascade,
  team_role public.team_role not null default 'member',
  added_by  uuid references public.profiles (id) on delete set null,
  joined_at timestamptz not null default now(),
  primary key (team_id, member_id)
);
create index team_memberships_member_idx on public.team_memberships (member_id);
create index team_memberships_coord_idx on public.team_memberships (team_id) where team_role = 'coordinator';

-- -----------------------------------------------------------------------------
-- Activities & milestones
-- -----------------------------------------------------------------------------
create table public.activities (
  id          uuid primary key default extensions.gen_random_uuid(),
  slug        extensions.citext not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title       text not null check (char_length(title) between 3 and 160),
  summary     text not null default '' check (char_length(summary) <= 400),
  body        text not null default '' check (char_length(body) <= 20000),
  kind        public.activity_kind not null default 'event',
  status      public.activity_status not null default 'draft',
  team_id     uuid references public.teams (id) on delete set null,
  starts_at   timestamptz,
  ends_at     timestamptz,
  location    text not null default '' check (char_length(location) <= 200),
  is_public   boolean not null default true,
  created_by  uuid references public.profiles (id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint activities_dates check (ends_at is null or starts_at is null or ends_at >= starts_at)
);
create index activities_status_idx on public.activities (status, starts_at desc);
create index activities_team_idx on public.activities (team_id);
create trigger activities_updated_at before update on public.activities
  for each row execute function public.set_updated_at();

create table public.milestones (
  id           uuid primary key default extensions.gen_random_uuid(),
  activity_id  uuid not null references public.activities (id) on delete cascade,
  title        text not null check (char_length(title) between 2 and 160),
  description  text not null default '',
  due_date     date,
  completed_at timestamptz,
  position     smallint not null default 0,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index milestones_activity_idx on public.milestones (activity_id, position);
create trigger milestones_updated_at before update on public.milestones
  for each row execute function public.set_updated_at();

create table public.activity_participants (
  activity_id uuid not null references public.activities (id) on delete cascade,
  member_id   uuid not null references public.profiles (id) on delete cascade,
  added_at    timestamptz not null default now(),
  primary key (activity_id, member_id)
);
create index activity_participants_member_idx on public.activity_participants (member_id);

create table public.attendance (
  activity_id   uuid not null references public.activities (id) on delete cascade,
  member_id     uuid not null references public.profiles (id) on delete cascade,
  status        public.attendance_status not null default 'registered',
  checked_in_at timestamptz,
  recorded_by   uuid references public.profiles (id) on delete set null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  primary key (activity_id, member_id)
);
create trigger attendance_updated_at before update on public.attendance
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- Tasks, assignments, submissions, evaluations
-- -----------------------------------------------------------------------------
create table public.tasks (
  id          uuid primary key default extensions.gen_random_uuid(),
  title       text not null check (char_length(title) between 3 and 160),
  description text not null default '' check (char_length(description) <= 10000),
  team_id     uuid references public.teams (id) on delete set null,
  activity_id uuid references public.activities (id) on delete set null,
  priority    public.task_priority not null default 'medium',
  status      public.task_status not null default 'open',
  points      integer not null default 0 check (points between 0 and 1000),
  due_at      timestamptz,
  created_by  uuid references public.profiles (id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index tasks_team_idx on public.tasks (team_id);
create index tasks_status_idx on public.tasks (status, due_at);
create trigger tasks_updated_at before update on public.tasks
  for each row execute function public.set_updated_at();

create table public.task_assignments (
  id           uuid primary key default extensions.gen_random_uuid(),
  task_id      uuid not null references public.tasks (id) on delete cascade,
  member_id    uuid not null references public.profiles (id) on delete cascade,
  status       public.assignment_status not null default 'assigned',
  assigned_by  uuid references public.profiles (id) on delete set null,
  assigned_at  timestamptz not null default now(),
  started_at   timestamptz,
  submitted_at timestamptz,
  reviewed_by  uuid references public.profiles (id) on delete set null,
  reviewed_at  timestamptz,
  review_note  text check (char_length(review_note) <= 2000),
  member_note  text check (char_length(member_note) <= 2000),
  updated_at   timestamptz not null default now(),
  unique (task_id, member_id),
  constraint assignments_no_self_review check (reviewed_by is null or reviewed_by <> member_id)
);
create index task_assignments_member_idx on public.task_assignments (member_id, status);
create trigger task_assignments_updated_at before update on public.task_assignments
  for each row execute function public.set_updated_at();

create table public.submissions (
  id            uuid primary key default extensions.gen_random_uuid(),
  assignment_id uuid not null references public.task_assignments (id) on delete cascade,
  member_id     uuid not null references public.profiles (id) on delete cascade,
  version       smallint not null default 1 check (version > 0),
  storage_path  text,
  file_name     text,
  mime_type     text,
  size_bytes    bigint check (size_bytes between 0 and 52428800),
  link_url      text check (link_url ~* '^https?://'),
  note          text not null default '' check (char_length(note) <= 4000),
  created_at    timestamptz not null default now(),
  unique (assignment_id, version),
  constraint submissions_has_content check (storage_path is not null or link_url is not null)
);
create index submissions_member_idx on public.submissions (member_id, created_at desc);

create table public.review_assignments (
  submission_id uuid not null references public.submissions (id) on delete cascade,
  reviewer_id   uuid not null references public.profiles (id) on delete cascade,
  assigned_by   uuid references public.profiles (id) on delete set null,
  assigned_at   timestamptz not null default now(),
  primary key (submission_id, reviewer_id)
);
create index review_assignments_reviewer_idx on public.review_assignments (reviewer_id);

create table public.evaluations (
  id            uuid primary key default extensions.gen_random_uuid(),
  submission_id uuid not null references public.submissions (id) on delete cascade,
  reviewer_id   uuid not null references public.profiles (id) on delete cascade,
  score         numeric(5,2) check (score between 0 and 100),
  decision      public.review_decision not null,
  feedback      text not null default '' check (char_length(feedback) <= 6000),
  created_at    timestamptz not null default now(),
  unique (submission_id, reviewer_id)
);

-- -----------------------------------------------------------------------------
-- Contribution point ledger (append-only)
-- -----------------------------------------------------------------------------
create table public.point_ledger (
  id              uuid primary key default extensions.gen_random_uuid(),
  member_id       uuid not null references public.profiles (id) on delete cascade,
  points          integer not null check (points between -1000 and 1000 and points <> 0),
  source          public.ledger_source not null,
  category        text not null default 'general' check (category ~ '^[a-z_]{2,40}$'),
  reason          text not null check (char_length(reason) between 5 and 1000),
  evidence_url    text check (evidence_url ~* '^https?://'),
  task_id         uuid references public.tasks (id) on delete set null,
  activity_id     uuid references public.activities (id) on delete set null,
  parent_entry_id uuid references public.point_ledger (id) on delete restrict,
  status          public.ledger_status not null default 'pending',
  requested_by    uuid references public.profiles (id) on delete set null,
  reviewed_by     uuid references public.profiles (id) on delete set null,
  reviewed_at     timestamptz,
  review_note     text check (char_length(review_note) <= 2000),
  created_at      timestamptz not null default now(),
  -- the beneficiary can never approve their own points
  constraint ledger_no_self_approval check (reviewed_by is null or reviewed_by <> member_id),
  constraint ledger_review_consistency check (
    (status = 'pending' and reviewed_by is null and reviewed_at is null)
    or (status <> 'pending' and reviewed_at is not null)
  ),
  constraint ledger_parent_required check (
    source not in ('adjustment', 'appeal') or parent_entry_id is not null
  )
);
create index point_ledger_member_idx on public.point_ledger (member_id, created_at desc);
create index point_ledger_pending_idx on public.point_ledger (created_at) where status = 'pending';
-- a member can only have one open appeal per entry
create unique index point_ledger_one_appeal_idx on public.point_ledger (parent_entry_id)
  where source = 'appeal' and status = 'pending';
-- a task assignment awards points once
create unique index point_ledger_task_once_idx on public.point_ledger (member_id, task_id)
  where source = 'task' and status <> 'rejected';

-- -----------------------------------------------------------------------------
-- Content: articles, governance documents
-- -----------------------------------------------------------------------------
create table public.articles (
  id           uuid primary key default extensions.gen_random_uuid(),
  slug         extensions.citext not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title        text not null check (char_length(title) between 3 and 200),
  excerpt      text not null default '' check (char_length(excerpt) <= 400),
  body         text not null default '' check (char_length(body) <= 100000),
  category     text not null default 'article' check (category in ('article', 'research', 'tutorial', 'news', 'resource')),
  tags         text[] not null default '{}' check (cardinality(tags) <= 10),
  cover_path   text,
  status       public.content_status not null default 'draft',
  author_id    uuid references public.profiles (id) on delete set null,
  published_at timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  constraint articles_published_at check (status <> 'published' or published_at is not null)
);
create index articles_published_idx on public.articles (published_at desc) where status = 'published';
create index articles_category_idx on public.articles (category);
create trigger articles_updated_at before update on public.articles
  for each row execute function public.set_updated_at();

create table public.governance_documents (
  id             uuid primary key default extensions.gen_random_uuid(),
  slug           extensions.citext not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title          text not null check (char_length(title) between 3 and 200),
  summary        text not null default '' check (char_length(summary) <= 600),
  body           text not null default '' check (char_length(body) <= 100000),
  category       text not null default 'policy' check (category in ('constitution', 'policy', 'code_of_conduct', 'procedure', 'report', 'minutes')),
  version        text not null default '1.0' check (version ~ '^[0-9]+(\.[0-9]+){0,2}$'),
  effective_date date,
  status         public.content_status not null default 'draft',
  created_by     uuid references public.profiles (id) on delete set null,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create trigger governance_updated_at before update on public.governance_documents
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- Recognition: badges
-- -----------------------------------------------------------------------------
create table public.badges (
  id          uuid primary key default extensions.gen_random_uuid(),
  key         text not null unique check (key ~ '^[a-z0-9_]{2,40}$'),
  name        text not null check (char_length(name) between 2 and 80),
  description text not null default '',
  criteria    text not null default '',
  icon        text not null default 'hexagon',
  created_at  timestamptz not null default now()
);

create table public.member_badges (
  member_id  uuid not null references public.profiles (id) on delete cascade,
  badge_id   uuid not null references public.badges (id) on delete cascade,
  awarded_by uuid references public.profiles (id) on delete set null,
  awarded_at timestamptz not null default now(),
  note       text,
  primary key (member_id, badge_id),
  constraint member_badges_no_self_award check (awarded_by is null or awarded_by <> member_id)
);

-- -----------------------------------------------------------------------------
-- Notifications, audit logs, contact messages
-- -----------------------------------------------------------------------------
create table public.notifications (
  id           uuid primary key default extensions.gen_random_uuid(),
  recipient_id uuid not null references public.profiles (id) on delete cascade,
  kind         text not null check (kind ~ '^[a-z_]{2,40}$'),
  title        text not null check (char_length(title) <= 200),
  body         text not null default '' check (char_length(body) <= 2000),
  link         text check (link ~ '^/'),       -- internal paths only
  read_at      timestamptz,
  created_at   timestamptz not null default now()
);
create index notifications_recipient_idx on public.notifications (recipient_id, created_at desc);
create index notifications_unread_idx on public.notifications (recipient_id) where read_at is null;

create table public.audit_logs (
  id          bigint generated always as identity primary key,
  actor_id    uuid,                 -- no FK: audit survives member deletion
  action      text not null,
  entity_type text not null,
  entity_id   text,
  details     jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now()
);
create index audit_logs_created_idx on public.audit_logs (created_at desc);
create index audit_logs_entity_idx on public.audit_logs (entity_type, entity_id);
create index audit_logs_actor_idx on public.audit_logs (actor_id);

create table public.contact_messages (
  id         uuid primary key default extensions.gen_random_uuid(),
  name       text not null check (char_length(name) between 2 and 120),
  email      text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(email) <= 254),
  subject    text not null check (char_length(subject) between 3 and 200),
  message    text not null check (char_length(message) between 10 and 5000),
  status     public.message_status not null default 'new',
  created_at timestamptz not null default now()
);
create index contact_messages_status_idx on public.contact_messages (status, created_at desc);

-- -----------------------------------------------------------------------------
-- Site settings (key/value, admin-managed)
-- -----------------------------------------------------------------------------
create table public.site_settings (
  key        text primary key check (key ~ '^[a-z_.]{2,60}$'),
  value      jsonb not null,
  updated_by uuid references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now()
);
