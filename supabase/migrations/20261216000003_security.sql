-- =============================================================================
-- DATALYSTIC CORE — 0003 Security: grants + Row Level Security
-- Principle: deny by default. Supabase grants ALL on new tables to anon and
-- authenticated; we revoke that and grant back only what each role needs.
-- Privileged writes go through the SECURITY DEFINER workflows in 0002.
-- =============================================================================

revoke all on all tables    in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;

-- Make future objects deny-by-default too
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;

-- Enable RLS everywhere
do $$
declare t text;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

-- -----------------------------------------------------------------------------
-- Function execute grants
-- -----------------------------------------------------------------------------
-- Helpers used inside policies and views (read-only, safe for everyone)
grant execute on function
  public.is_active_member(uuid), public.has_role(text, uuid), public.has_permission(text, uuid),
  public.is_team_member(uuid, uuid), public.is_team_coordinator(uuid, uuid),
  public.can_manage_task(uuid, uuid), public.coordinates_member(uuid, uuid),
  public.public_stats()
to anon, authenticated;

-- Workflows for signed-in users (each checks permissions internally)
grant execute on function
  public.submit_membership_application(text, text, public.membership_category, text, text[], text, text),
  public.review_membership_application(uuid, public.application_status, text),
  public.admin_update_member(uuid, public.member_status, public.membership_category),
  public.set_member_role(uuid, text, boolean),
  public.set_team_member(uuid, uuid, public.team_role),
  public.remove_team_member(uuid, uuid),
  public.assign_task(uuid, uuid[]),
  public.unassign_task(uuid),
  public.update_my_assignment(uuid, public.assignment_status, text),
  public.review_assignment(uuid, public.review_decision, text),
  public.submit_contribution_claim(integer, text, text, text, uuid),
  public.propose_points(uuid, integer, text, text, text, uuid),
  public.review_points(uuid, boolean, text),
  public.appeal_points(uuid, text),
  public.mark_notifications_read(uuid[]),
  public.my_contribution_summary(),
  public.admin_overview()
to authenticated;

-- bootstrap_admin, notify, write_audit, require_permission: no client access.

-- -----------------------------------------------------------------------------
-- Reference data: roles, permissions, badges, settings
-- -----------------------------------------------------------------------------
grant select on public.roles, public.permissions, public.role_permissions, public.badges to anon, authenticated;
create policy "reference roles readable"       on public.roles            for select using (true);
create policy "reference permissions readable" on public.permissions      for select using (true);
create policy "reference map readable"         on public.role_permissions for select using (true);
create policy "badges readable"                on public.badges           for select using (true);

grant insert, update, delete on public.badges to authenticated;
create policy "badges managed by settings admins" on public.badges for all to authenticated
  using (public.has_permission('settings.manage')) with check (public.has_permission('settings.manage'));

grant select on public.site_settings to anon, authenticated;
grant insert, update on public.site_settings to authenticated;
create policy "settings readable"   on public.site_settings for select using (true);
create policy "settings insertable" on public.site_settings for insert to authenticated
  with check (public.has_permission('settings.manage') and updated_by = auth.uid());
create policy "settings updatable"  on public.site_settings for update to authenticated
  using (public.has_permission('settings.manage')) with check (updated_by = auth.uid());

-- -----------------------------------------------------------------------------
-- Profiles
-- -----------------------------------------------------------------------------
grant select on public.profiles to authenticated;
-- Members can edit only these columns of their own row. Status, category,
-- email and timestamps change only through audited workflows.
grant update (full_name, handle, headline, bio, avatar_path, location, expertise,
              website_url, github_url, linkedin_url, is_public)
  on public.profiles to authenticated;

create policy "profiles: read own"            on public.profiles for select to authenticated
  using (id = auth.uid());
create policy "profiles: staff read all"      on public.profiles for select to authenticated
  using (public.has_permission('members.view_all'));
create policy "profiles: coordinators read team" on public.profiles for select to authenticated
  using (public.coordinates_member(id));
create policy "profiles: update own"          on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

grant select on public.member_directory, public.team_directory to anon, authenticated;

grant select on public.member_roles to authenticated;
create policy "member_roles: read own or staff" on public.member_roles for select to authenticated
  using (member_id = auth.uid() or public.has_permission('members.view_all'));

-- -----------------------------------------------------------------------------
-- Membership applications (writes via workflows)
-- -----------------------------------------------------------------------------
grant select on public.membership_applications to authenticated;
create policy "applications: read own or reviewers" on public.membership_applications for select to authenticated
  using (applicant_id = auth.uid() or public.has_permission('applications.review'));

-- -----------------------------------------------------------------------------
-- Teams
-- -----------------------------------------------------------------------------
grant select on public.teams to anon, authenticated;
grant insert, update, delete on public.teams to authenticated;
create policy "teams: public read active" on public.teams for select
  using (is_active or public.has_permission('teams.manage'));
create policy "teams: managers insert" on public.teams for insert to authenticated
  with check (public.has_permission('teams.manage') and created_by = auth.uid());
create policy "teams: managers update" on public.teams for update to authenticated
  using (public.has_permission('teams.manage')) with check (public.has_permission('teams.manage'));
create policy "teams: managers delete" on public.teams for delete to authenticated
  using (public.has_permission('teams.manage'));

grant select on public.team_memberships to authenticated;
create policy "team_memberships: members see their teams" on public.team_memberships for select to authenticated
  using (member_id = auth.uid() or public.is_team_member(team_id) or public.has_permission('teams.manage'));

-- -----------------------------------------------------------------------------
-- Activities, milestones, participants, attendance
-- -----------------------------------------------------------------------------
grant select on public.activities to anon, authenticated;
grant insert, update, delete on public.activities to authenticated;
create policy "activities: visible" on public.activities for select
  using (
    (status <> 'draft' and (is_public or public.is_active_member()))
    or public.has_permission('activities.manage')
  );
create policy "activities: managers insert" on public.activities for insert to authenticated
  with check (public.has_permission('activities.manage') and created_by = auth.uid());
create policy "activities: managers update" on public.activities for update to authenticated
  using (public.has_permission('activities.manage')) with check (public.has_permission('activities.manage'));
create policy "activities: managers delete" on public.activities for delete to authenticated
  using (public.has_permission('activities.manage'));

grant select on public.milestones to anon, authenticated;
grant insert, update, delete on public.milestones to authenticated;
create policy "milestones: visible with activity" on public.milestones for select
  using (exists (select 1 from public.activities a where a.id = milestones.activity_id));
create policy "milestones: managers write" on public.milestones for all to authenticated
  using (public.has_permission('activities.manage')) with check (public.has_permission('activities.manage'));

grant select, insert, delete on public.activity_participants to authenticated;
create policy "participants: read own or managers" on public.activity_participants for select to authenticated
  using (member_id = auth.uid() or public.has_permission('activities.manage'));
create policy "participants: managers write" on public.activity_participants for insert to authenticated
  with check (public.has_permission('activities.manage'));
create policy "participants: managers delete" on public.activity_participants for delete to authenticated
  using (public.has_permission('activities.manage'));

grant select, insert, update, delete on public.attendance to authenticated;
create policy "attendance: read own or managers" on public.attendance for select to authenticated
  using (member_id = auth.uid() or public.has_permission('activities.manage'));
create policy "attendance: managers write" on public.attendance for all to authenticated
  using (public.has_permission('activities.manage'))
  with check (public.has_permission('activities.manage') and recorded_by = auth.uid());

-- -----------------------------------------------------------------------------
-- Tasks & assignments
-- -----------------------------------------------------------------------------
grant select, insert, update, delete on public.tasks to authenticated;
create policy "tasks: managers and assignees read" on public.tasks for select to authenticated
  using (
    public.can_manage_task(tasks.id)
    or exists (select 1 from public.task_assignments ta where ta.task_id = tasks.id and ta.member_id = auth.uid())
    or (team_id is not null and public.is_team_member(team_id) and public.is_active_member())
  );
create policy "tasks: managers or coordinators create" on public.tasks for insert to authenticated
  with check (
    created_by = auth.uid()
    and (public.has_permission('tasks.manage') or public.is_team_coordinator(team_id))
  );
create policy "tasks: managers update" on public.tasks for update to authenticated
  using (public.can_manage_task(id))
  with check (public.has_permission('tasks.manage') or public.is_team_coordinator(team_id));
create policy "tasks: global managers delete" on public.tasks for delete to authenticated
  using (public.has_permission('tasks.manage'));

grant select on public.task_assignments to authenticated;
create policy "assignments: own or managers" on public.task_assignments for select to authenticated
  using (member_id = auth.uid() or public.can_manage_task(task_id));

-- -----------------------------------------------------------------------------
-- Submissions, review assignments, evaluations
-- -----------------------------------------------------------------------------
grant select, insert on public.submissions to authenticated;
create policy "submissions: owner, managers, assigned reviewers read" on public.submissions for select to authenticated
  using (
    member_id = auth.uid()
    or exists (select 1 from public.task_assignments a where a.id = submissions.assignment_id and public.can_manage_task(a.task_id))
    or exists (select 1 from public.review_assignments r where r.submission_id = submissions.id and r.reviewer_id = auth.uid())
  );
create policy "submissions: owner inserts on own assignment" on public.submissions for insert to authenticated
  with check (
    member_id = auth.uid()
    and public.is_active_member()
    and exists (select 1 from public.task_assignments a
                 where a.id = submissions.assignment_id and a.member_id = auth.uid()
                   and a.status in ('assigned', 'in_progress', 'changes_requested'))
    and (storage_path is null or storage_path like auth.uid()::text || '/%')
  );

grant select, insert, delete on public.review_assignments to authenticated;
create policy "review_assignments: reviewer or managers read" on public.review_assignments for select to authenticated
  using (reviewer_id = auth.uid() or public.has_permission('tasks.manage'));
create policy "review_assignments: managers assign" on public.review_assignments for insert to authenticated
  with check (
    public.has_permission('tasks.manage')
    and public.has_permission('submissions.review', review_assignments.reviewer_id)
    and not exists (select 1 from public.submissions s
                     where s.id = review_assignments.submission_id and s.member_id = review_assignments.reviewer_id)
  );
create policy "review_assignments: managers remove" on public.review_assignments for delete to authenticated
  using (public.has_permission('tasks.manage'));

grant select, insert on public.evaluations to authenticated;
create policy "evaluations: reviewer, owner, managers read" on public.evaluations for select to authenticated
  using (
    reviewer_id = auth.uid()
    or exists (select 1 from public.submissions s where s.id = evaluations.submission_id and s.member_id = auth.uid())
    or public.has_permission('tasks.manage')
  );
create policy "evaluations: assigned reviewers insert" on public.evaluations for insert to authenticated
  with check (
    reviewer_id = auth.uid()
    and public.has_permission('submissions.review')
    and exists (select 1 from public.review_assignments r where r.submission_id = evaluations.submission_id and r.reviewer_id = auth.uid())
  );

-- -----------------------------------------------------------------------------
-- Point ledger (writes via workflows only)
-- -----------------------------------------------------------------------------
grant select on public.point_ledger to authenticated;
create policy "ledger: own, reviewers, team coordinators read" on public.point_ledger for select to authenticated
  using (
    member_id = auth.uid()
    or public.has_permission('points.review')
    or (public.has_permission('points.award') and public.coordinates_member(member_id))
  );

-- -----------------------------------------------------------------------------
-- Articles & governance documents
-- -----------------------------------------------------------------------------
grant select on public.articles to anon, authenticated;
grant insert, update, delete on public.articles to authenticated;
create policy "articles: published are public" on public.articles for select
  using (status = 'published' or public.has_permission('content.manage'));
create policy "articles: editors insert" on public.articles for insert to authenticated
  with check (public.has_permission('content.manage') and author_id = auth.uid());
create policy "articles: editors update" on public.articles for update to authenticated
  using (public.has_permission('content.manage')) with check (public.has_permission('content.manage'));
create policy "articles: editors delete" on public.articles for delete to authenticated
  using (public.has_permission('content.manage'));

grant select on public.governance_documents to anon, authenticated;
grant insert, update, delete on public.governance_documents to authenticated;
create policy "governance: published are public" on public.governance_documents for select
  using (status = 'published' or public.has_permission('governance.manage'));
create policy "governance: managers write" on public.governance_documents for all to authenticated
  using (public.has_permission('governance.manage')) with check (public.has_permission('governance.manage'));

-- -----------------------------------------------------------------------------
-- Badges awarded
-- -----------------------------------------------------------------------------
grant select on public.member_badges to anon, authenticated;
grant insert, delete on public.member_badges to authenticated;
create policy "member_badges: readable" on public.member_badges for select using (true);
create policy "member_badges: awarders insert" on public.member_badges for insert to authenticated
  with check (public.has_permission('badges.award') and awarded_by = auth.uid() and member_id <> auth.uid());
create policy "member_badges: awarders revoke" on public.member_badges for delete to authenticated
  using (public.has_permission('badges.award'));

-- -----------------------------------------------------------------------------
-- Notifications
-- -----------------------------------------------------------------------------
grant select on public.notifications to authenticated;
grant update (read_at) on public.notifications to authenticated;
create policy "notifications: read own"   on public.notifications for select to authenticated
  using (recipient_id = auth.uid());
create policy "notifications: update own" on public.notifications for update to authenticated
  using (recipient_id = auth.uid()) with check (recipient_id = auth.uid());

-- -----------------------------------------------------------------------------
-- Audit log (read-only, admins)
-- -----------------------------------------------------------------------------
grant select on public.audit_logs to authenticated;
create policy "audit: admins read" on public.audit_logs for select to authenticated
  using (public.has_permission('audit.view'));

-- -----------------------------------------------------------------------------
-- Contact messages (anyone can send; staff read)
-- -----------------------------------------------------------------------------
grant insert on public.contact_messages to anon, authenticated;
grant select, update (status) on public.contact_messages to authenticated;
create policy "contact: anyone sends" on public.contact_messages for insert
  with check (status = 'new');
create policy "contact: staff read" on public.contact_messages for select to authenticated
  using (public.has_permission('messages.view'));
create policy "contact: staff triage" on public.contact_messages for update to authenticated
  using (public.has_permission('messages.view')) with check (public.has_permission('messages.view'));
