-- =============================================================================
-- DATALYSTIC CORE — 0002 Reference data, helpers, workflows, audit
-- All privileged workflows run as SECURITY DEFINER functions that check the
-- caller's permissions with auth.uid(). search_path is pinned to '' everywhere.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Reference data: roles, permissions, role ↔ permission map, badges
-- -----------------------------------------------------------------------------
insert into public.roles (key, name, description, rank) values
  ('member',            'Member',            'Approved community member',                         10),
  ('reviewer',          'Reviewer',          'Evaluates submissions and research output',         20),
  ('team_coordinator',  'Team Coordinator',  'Leads a team: assigns tasks, tracks progress',      30),
  ('executive_council', 'Executive Council', 'Governs the community and approves contributions',  40),
  ('administrator',     'Administrator',     'Full system administration',                        50);

insert into public.permissions (key, description) values
  ('members.view_all',     'View every member record, including private fields'),
  ('members.manage',       'Change member status and membership category'),
  ('roles.manage',         'Grant and revoke roles'),
  ('applications.review',  'Approve or reject membership applications'),
  ('teams.manage',         'Create and edit teams, assign coordinators and members'),
  ('tasks.manage',         'Create, assign and review tasks for any team'),
  ('points.award',         'Propose contribution points for members'),
  ('points.review',        'Approve or reject contribution points'),
  ('activities.manage',    'Create and edit activities, milestones and attendance'),
  ('content.manage',       'Write and publish articles and research resources'),
  ('governance.manage',    'Publish governance documents'),
  ('submissions.review',   'Evaluate submissions assigned for review'),
  ('badges.award',         'Award achievement badges'),
  ('messages.view',        'Read contact form messages'),
  ('analytics.view',       'View community analytics'),
  ('audit.view',           'Read the audit log'),
  ('settings.manage',      'Change system settings');

insert into public.role_permissions (role_key, permission_key)
select 'administrator', key from public.permissions;

insert into public.role_permissions (role_key, permission_key) values
  ('executive_council', 'members.view_all'),
  ('executive_council', 'applications.review'),
  ('executive_council', 'teams.manage'),
  ('executive_council', 'tasks.manage'),
  ('executive_council', 'points.award'),
  ('executive_council', 'points.review'),
  ('executive_council', 'activities.manage'),
  ('executive_council', 'content.manage'),
  ('executive_council', 'governance.manage'),
  ('executive_council', 'badges.award'),
  ('executive_council', 'messages.view'),
  ('executive_council', 'analytics.view'),
  ('team_coordinator',  'points.award'),
  ('reviewer',          'submissions.review');

insert into public.badges (key, name, description, criteria, icon) values
  ('first_contribution', 'First Contribution', 'Earned a first approved contribution.',        'One approved ledger entry',       'spark'),
  ('task_finisher',      'Task Finisher',      'Completed ten approved tasks.',                 'Ten approved task assignments',   'check'),
  ('centurion',          'Centurion',          'Reached 100 approved contribution points.',     '100 approved points',             'hexagon'),
  ('mentor',             'Mentor',             'Recognised by the council for guiding others.', 'Awarded by the Executive Council','compass');

insert into public.site_settings (key, value) values
  ('applications.open', 'true'::jsonb),
  ('points.max_claim',  '100'::jsonb);

-- -----------------------------------------------------------------------------
-- Permission helpers (used by RLS and workflows)
-- -----------------------------------------------------------------------------
create or replace function public.is_active_member(uid uuid default auth.uid())
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (select 1 from public.profiles p where p.id = uid and p.status = 'active');
$$;

create or replace function public.has_role(role text, uid uuid default auth.uid())
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.member_roles mr
    join public.profiles p on p.id = mr.member_id and p.status = 'active'
    where mr.member_id = uid and mr.role_key = role
  );
$$;

create or replace function public.has_permission(perm text, uid uuid default auth.uid())
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.member_roles mr
    join public.role_permissions rp on rp.role_key = mr.role_key
    join public.profiles p on p.id = mr.member_id and p.status = 'active'
    where mr.member_id = uid and rp.permission_key = perm
  );
$$;

create or replace function public.is_team_member(team uuid, uid uuid default auth.uid())
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (select 1 from public.team_memberships tm where tm.team_id = team and tm.member_id = uid);
$$;

create or replace function public.is_team_coordinator(team uuid, uid uuid default auth.uid())
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select team is not null and exists (
    select 1
    from public.team_memberships tm
    join public.profiles p on p.id = tm.member_id and p.status = 'active'
    where tm.team_id = team and tm.member_id = uid and tm.team_role = 'coordinator'
  );
$$;

-- Can the caller manage this task (global permission, or coordinator of its team)?
create or replace function public.can_manage_task(task uuid, uid uuid default auth.uid())
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select public.has_permission('tasks.manage', uid)
      or exists (select 1 from public.tasks t where t.id = task and public.is_team_coordinator(t.team_id, uid));
$$;

-- Does the caller coordinate any team that this member belongs to?
create or replace function public.coordinates_member(member uuid, uid uuid default auth.uid())
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.team_memberships mine
    join public.team_memberships theirs on theirs.team_id = mine.team_id
    where mine.member_id = uid and mine.team_role = 'coordinator' and theirs.member_id = member
  ) and public.is_active_member(uid);
$$;

-- Small helper used by workflows
create or replace function public.require_permission(perm text)
returns void
language plpgsql stable security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Not authenticated' using errcode = '28000';
  end if;
  if not public.has_permission(perm) then
    raise exception 'Permission denied: %', perm using errcode = '42501';
  end if;
end;
$$;

-- -----------------------------------------------------------------------------
-- Notifications helper (internal)
-- -----------------------------------------------------------------------------
create or replace function public.notify(recipient uuid, kind text, title text, body text default '', link text default null)
returns void
language sql security definer
set search_path = ''
as $$
  insert into public.notifications (recipient_id, kind, title, body, link)
  values (recipient, kind, title, coalesce(body, ''), link);
$$;

-- -----------------------------------------------------------------------------
-- Audit logging
-- -----------------------------------------------------------------------------
create or replace function public.write_audit(action text, entity_type text, entity_id text, details jsonb default '{}'::jsonb)
returns void
language sql security definer
set search_path = ''
as $$
  insert into public.audit_logs (actor_id, action, entity_type, entity_id, details)
  values (auth.uid(), action, entity_type, entity_id, coalesce(details, '{}'::jsonb));
$$;

-- Generic row-change audit trigger. Records changed columns only for updates.
create or replace function public.audit_row_change()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
declare
  rec jsonb;
  old_rec jsonb;
  changes jsonb := '{}'::jsonb;
  k text;
  entity text;
begin
  if tg_op = 'DELETE' then
    rec := to_jsonb(old);
  else
    rec := to_jsonb(new);
  end if;

  entity := coalesce(rec ->> 'id', rec ->> 'key',
                     concat_ws(':', rec ->> 'team_id', rec ->> 'member_id', rec ->> 'role_key', rec ->> 'badge_id', rec ->> 'permission_key'));

  if tg_op = 'UPDATE' then
    old_rec := to_jsonb(old);
    for k in select jsonb_object_keys(rec) loop
      if k not in ('updated_at', 'body', 'description', 'bio') and (rec -> k) is distinct from (old_rec -> k) then
        changes := changes || jsonb_build_object(k, jsonb_build_object('from', old_rec -> k, 'to', rec -> k));
      end if;
    end loop;
    if changes = '{}'::jsonb then
      return new;
    end if;
  elsif tg_op = 'INSERT' then
    changes := rec - 'body' - 'description' - 'bio';
  else
    changes := jsonb_build_object('deleted', rec - 'body' - 'description' - 'bio');
  end if;

  insert into public.audit_logs (actor_id, action, entity_type, entity_id, details)
  values (auth.uid(), lower(tg_op), tg_table_name, entity, changes);

  return coalesce(new, old);
end;
$$;

do $$
declare t text;
begin
  foreach t in array array[
    'member_roles', 'team_memberships', 'teams', 'tasks', 'task_assignments', 'point_ledger',
    'membership_applications', 'articles', 'activities', 'governance_documents', 'member_badges',
    'role_permissions', 'site_settings'
  ] loop
    execute format(
      'create trigger %I after insert or update or delete on public.%I for each row execute function public.audit_row_change()',
      t || '_audit', t);
  end loop;
end $$;

-- Profiles: audit only privileged columns (status, category), not routine edits
create or replace function public.audit_profile_change()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  if new.status is distinct from old.status or new.membership_category is distinct from old.membership_category then
    insert into public.audit_logs (actor_id, action, entity_type, entity_id, details)
    values (auth.uid(), 'update', 'profiles', new.id::text, jsonb_build_object(
      'status', jsonb_build_object('from', old.status, 'to', new.status),
      'membership_category', jsonb_build_object('from', old.membership_category, 'to', new.membership_category)));
  end if;
  return new;
end;
$$;
create trigger profiles_audit after update on public.profiles
  for each row execute function public.audit_profile_change();

-- -----------------------------------------------------------------------------
-- Auth integration: every new auth user gets a pending profile
-- -----------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    new.email,
    left(coalesce(new.raw_user_meta_data ->> 'full_name', ''), 120)
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.handle_user_email_change()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  if new.email is distinct from old.email then
    update public.profiles set email = new.email where id = new.id;
  end if;
  return new;
end;
$$;

create trigger on_auth_user_email_changed
  after update of email on auth.users
  for each row execute function public.handle_user_email_change();

-- One-time bootstrap for the first administrator. Callable only by the
-- database owner / service role (e.g. from the Supabase SQL editor).
create or replace function public.bootstrap_admin(admin_email text)
returns uuid
language plpgsql security definer
set search_path = ''
as $$
declare uid uuid;
begin
  select id into uid from public.profiles where email = admin_email;
  if uid is null then
    raise exception 'No profile for %. Register and verify that account first.', admin_email;
  end if;
  update public.profiles set status = 'active', joined_at = coalesce(joined_at, now()) where id = uid;
  insert into public.member_roles (member_id, role_key) values (uid, 'member'), (uid, 'administrator')
  on conflict do nothing;
  perform public.write_audit('bootstrap_admin', 'profiles', uid::text, jsonb_build_object('email', admin_email));
  return uid;
end;
$$;

-- -----------------------------------------------------------------------------
-- Workflow: membership applications
-- -----------------------------------------------------------------------------
create or replace function public.submit_membership_application(
  p_full_name text, p_affiliation text, p_category public.membership_category,
  p_experience text, p_interests text[], p_motivation text, p_portfolio_url text default null
)
returns uuid
language plpgsql security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  app_id uuid;
  is_open boolean;
begin
  if uid is null then raise exception 'Not authenticated' using errcode = '28000'; end if;
  select coalesce((value)::text::boolean, true) into is_open from public.site_settings where key = 'applications.open';
  if is_open is false then raise exception 'Applications are currently closed'; end if;
  if public.is_active_member(uid) then raise exception 'You are already an active member'; end if;

  insert into public.membership_applications
    (applicant_id, full_name, affiliation, membership_category, experience_level, interests, motivation, portfolio_url)
  values
    (uid, trim(p_full_name), coalesce(trim(p_affiliation), ''), p_category, p_experience,
     coalesce(p_interests, '{}'), trim(p_motivation), nullif(trim(p_portfolio_url), ''))
  returning id into app_id;

  update public.profiles set full_name = trim(p_full_name) where id = uid and full_name = '';
  return app_id;
exception
  when unique_violation then
    raise exception 'You already have an application under review';
end;
$$;

create or replace function public.review_membership_application(
  p_application_id uuid, p_decision public.application_status, p_note text default null
)
returns void
language plpgsql security definer
set search_path = ''
as $$
declare
  app public.membership_applications;
begin
  perform public.require_permission('applications.review');
  if p_decision = 'pending' then raise exception 'Decision must be approved, rejected or waitlisted'; end if;

  select * into app from public.membership_applications where id = p_application_id for update;
  if not found then raise exception 'Application not found'; end if;
  if app.status not in ('pending', 'waitlisted') then raise exception 'Application has already been decided'; end if;
  if app.applicant_id = auth.uid() then raise exception 'You cannot review your own application'; end if;

  update public.membership_applications
     set status = p_decision, reviewed_by = auth.uid(), reviewed_at = now(), review_note = nullif(trim(p_note), '')
   where id = p_application_id;

  if p_decision = 'approved' then
    update public.profiles
       set status = 'active',
           joined_at = coalesce(joined_at, now()),
           membership_category = app.membership_category,
           full_name = case when full_name = '' then app.full_name else full_name end
     where id = app.applicant_id;
    insert into public.member_roles (member_id, role_key, granted_by)
    values (app.applicant_id, 'member', auth.uid())
    on conflict do nothing;
    perform public.notify(app.applicant_id, 'application_approved', 'Welcome to Datalystic Core',
      'Your membership application was approved. Your member portal is now unlocked.', '/portal');
  elsif p_decision = 'rejected' then
    perform public.notify(app.applicant_id, 'application_rejected', 'Membership application update',
      coalesce(nullif(trim(p_note), ''), 'Your application was not approved this time.'), '/portal/application');
  else
    perform public.notify(app.applicant_id, 'application_waitlisted', 'Membership application waitlisted',
      coalesce(nullif(trim(p_note), ''), 'Your application is on our waitlist.'), '/portal/application');
  end if;
end;
$$;

-- -----------------------------------------------------------------------------
-- Workflow: member administration
-- -----------------------------------------------------------------------------
create or replace function public.admin_update_member(
  p_member_id uuid, p_status public.member_status, p_category public.membership_category
)
returns void
language plpgsql security definer
set search_path = ''
as $$
begin
  perform public.require_permission('members.manage');
  if p_member_id = auth.uid() and p_status <> 'active' then
    raise exception 'You cannot suspend or deactivate your own account';
  end if;
  update public.profiles
     set status = p_status,
         membership_category = p_category,
         joined_at = case when p_status = 'active' then coalesce(joined_at, now()) else joined_at end
   where id = p_member_id;
  if not found then raise exception 'Member not found'; end if;
  if p_status = 'active' then
    insert into public.member_roles (member_id, role_key, granted_by) values (p_member_id, 'member', auth.uid())
    on conflict do nothing;
  end if;
end;
$$;

create or replace function public.set_member_role(p_member_id uuid, p_role text, p_grant boolean)
returns void
language plpgsql security definer
set search_path = ''
as $$
declare
  caller_rank smallint;
  target_rank smallint;
begin
  perform public.require_permission('roles.manage');
  select rank into target_rank from public.roles where key = p_role;
  if target_rank is null then raise exception 'Unknown role %', p_role; end if;
  select max(r.rank) into caller_rank
    from public.member_roles mr join public.roles r on r.key = mr.role_key
   where mr.member_id = auth.uid();
  if target_rank > caller_rank then raise exception 'You cannot manage a role above your own'; end if;
  if p_member_id = auth.uid() and p_role = 'administrator' and not p_grant then
    raise exception 'You cannot remove your own administrator role';
  end if;
  if p_grant then
    if not public.is_active_member(p_member_id) then raise exception 'Only active members can hold roles'; end if;
    insert into public.member_roles (member_id, role_key, granted_by) values (p_member_id, p_role, auth.uid())
    on conflict do nothing;
    perform public.notify(p_member_id, 'role_granted', 'New role: ' || (select name from public.roles where key = p_role), '', '/portal');
  else
    if p_role = 'administrator'
       and (select count(*) from public.member_roles where role_key = 'administrator') <= 1 then
      raise exception 'At least one administrator must remain';
    end if;
    delete from public.member_roles where member_id = p_member_id and role_key = p_role;
  end if;
end;
$$;

-- -----------------------------------------------------------------------------
-- Workflow: teams
-- -----------------------------------------------------------------------------
create or replace function public.set_team_member(p_team_id uuid, p_member_id uuid, p_role public.team_role)
returns void
language plpgsql security definer
set search_path = ''
as $$
begin
  perform public.require_permission('teams.manage');
  if not public.is_active_member(p_member_id) then raise exception 'Only active members can join teams'; end if;
  insert into public.team_memberships (team_id, member_id, team_role, added_by)
  values (p_team_id, p_member_id, p_role, auth.uid())
  on conflict (team_id, member_id) do update set team_role = excluded.team_role;
  if p_role = 'coordinator' then
    insert into public.member_roles (member_id, role_key, granted_by) values (p_member_id, 'team_coordinator', auth.uid())
    on conflict do nothing;
  end if;
  perform public.notify(p_member_id, 'team_update',
    case when p_role = 'coordinator' then 'You are now coordinating ' else 'You joined ' end
      || (select name from public.teams where id = p_team_id), '', '/portal');
end;
$$;

create or replace function public.remove_team_member(p_team_id uuid, p_member_id uuid)
returns void
language plpgsql security definer
set search_path = ''
as $$
begin
  perform public.require_permission('teams.manage');
  delete from public.team_memberships where team_id = p_team_id and member_id = p_member_id;
  -- drop the coordinator role if they no longer coordinate any team
  if not exists (select 1 from public.team_memberships where member_id = p_member_id and team_role = 'coordinator') then
    delete from public.member_roles where member_id = p_member_id and role_key = 'team_coordinator';
  end if;
end;
$$;

-- -----------------------------------------------------------------------------
-- Workflow: tasks
-- -----------------------------------------------------------------------------
create or replace function public.assign_task(p_task_id uuid, p_member_ids uuid[])
returns integer
language plpgsql security definer
set search_path = ''
as $$
declare
  t public.tasks;
  m uuid;
  n integer := 0;
begin
  if not public.can_manage_task(p_task_id) then raise exception 'Permission denied' using errcode = '42501'; end if;
  select * into t from public.tasks where id = p_task_id;
  if t.status in ('completed', 'cancelled') then raise exception 'Task is closed'; end if;
  foreach m in array coalesce(p_member_ids, '{}') loop
    if not public.is_active_member(m) then raise exception 'Member % is not active', m; end if;
    if t.team_id is not null and not public.has_permission('tasks.manage') and not public.is_team_member(t.team_id, m) then
      raise exception 'Coordinators can only assign members of their own team';
    end if;
    insert into public.task_assignments (task_id, member_id, assigned_by)
    values (p_task_id, m, auth.uid())
    on conflict (task_id, member_id) do nothing;
    if found then
      n := n + 1;
      perform public.notify(m, 'task_assigned', 'New task: ' || t.title,
        coalesce('Due ' || to_char(t.due_at at time zone 'UTC', 'DD Mon YYYY'), 'No deadline set'),
        '/portal/tasks/' || t.id);
    end if;
  end loop;
  if n > 0 and t.status = 'open' then
    update public.tasks set status = 'in_progress' where id = p_task_id;
  end if;
  return n;
end;
$$;

create or replace function public.unassign_task(p_assignment_id uuid)
returns void
language plpgsql security definer
set search_path = ''
as $$
declare a public.task_assignments;
begin
  select * into a from public.task_assignments where id = p_assignment_id;
  if not found then raise exception 'Assignment not found'; end if;
  if not public.can_manage_task(a.task_id) then raise exception 'Permission denied' using errcode = '42501'; end if;
  if a.status = 'approved' then raise exception 'Approved work cannot be unassigned'; end if;
  delete from public.task_assignments where id = p_assignment_id;
end;
$$;

-- Members move their own assignment forward: assigned → in_progress → submitted
create or replace function public.update_my_assignment(p_assignment_id uuid, p_status public.assignment_status, p_note text default null)
returns void
language plpgsql security definer
set search_path = ''
as $$
declare a public.task_assignments;
begin
  select * into a from public.task_assignments where id = p_assignment_id for update;
  if not found or a.member_id <> auth.uid() then raise exception 'Assignment not found'; end if;
  if not public.is_active_member() then raise exception 'Your membership is not active'; end if;
  if (a.status, p_status) not in (
      ('assigned'::public.assignment_status, 'in_progress'::public.assignment_status),
      ('in_progress', 'submitted'),
      ('changes_requested', 'in_progress'),
      ('changes_requested', 'submitted'),
      ('assigned', 'submitted')) then
    raise exception 'Cannot move a task from % to %', a.status, p_status;
  end if;
  update public.task_assignments
     set status = p_status,
         started_at = case when p_status = 'in_progress' then coalesce(started_at, now()) else started_at end,
         submitted_at = case when p_status = 'submitted' then now() else submitted_at end,
         member_note = coalesce(nullif(trim(p_note), ''), member_note)
   where id = p_assignment_id;

  if p_status = 'submitted' then
    -- tell whoever assigned it
    if a.assigned_by is not null then
      perform public.notify(a.assigned_by, 'task_submitted', 'Work submitted for review',
        (select full_name from public.profiles where id = a.member_id) || ' submitted "' ||
        (select title from public.tasks where id = a.task_id) || '"', '/admin/tasks/' || a.task_id);
    end if;
  end if;
end;
$$;

-- Managers review submitted work. Approval writes an approved ledger entry
-- (reviewer ≠ member is enforced by table constraints as well as here).
create or replace function public.review_assignment(p_assignment_id uuid, p_decision public.review_decision, p_note text default null)
returns void
language plpgsql security definer
set search_path = ''
as $$
declare
  a public.task_assignments;
  t public.tasks;
begin
  select * into a from public.task_assignments where id = p_assignment_id for update;
  if not found then raise exception 'Assignment not found'; end if;
  if not public.can_manage_task(a.task_id) then raise exception 'Permission denied' using errcode = '42501'; end if;
  if a.member_id = auth.uid() then raise exception 'You cannot review your own work'; end if;
  if a.status <> 'submitted' then raise exception 'Only submitted work can be reviewed'; end if;
  select * into t from public.tasks where id = a.task_id;

  update public.task_assignments
     set status = case when p_decision = 'approved' then 'approved'::public.assignment_status
                       else 'changes_requested'::public.assignment_status end,
         reviewed_by = auth.uid(), reviewed_at = now(), review_note = nullif(trim(p_note), '')
   where id = p_assignment_id;

  if p_decision = 'approved' then
    if t.points > 0 then
      insert into public.point_ledger
        (member_id, points, source, category, reason, task_id, status, requested_by, reviewed_by, reviewed_at)
      values
        (a.member_id, t.points, 'task', 'task_completion', 'Completed task: ' || t.title, t.id,
         'approved', auth.uid(), auth.uid(), now());
    end if;
    perform public.notify(a.member_id, 'task_approved', 'Task approved: ' || t.title,
      case when t.points > 0 then t.points || ' contribution points added.' else '' end, '/portal/tasks/' || t.id);
    -- close the task when every assignee is approved
    if not exists (select 1 from public.task_assignments where task_id = t.id and status <> 'approved') then
      update public.tasks set status = 'completed' where id = t.id;
    end if;
  else
    perform public.notify(a.member_id, 'task_changes', 'Changes requested: ' || t.title,
      coalesce(nullif(trim(p_note), ''), ''), '/portal/tasks/' || t.id);
  end if;
end;
$$;

-- -----------------------------------------------------------------------------
-- Workflow: contribution point ledger
-- -----------------------------------------------------------------------------

-- Ledger rows are immutable except for the single pending → decided transition.
create or replace function public.guard_point_ledger()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    raise exception 'Ledger entries cannot be deleted; record an adjustment instead';
  end if;
  if old.status <> 'pending' then
    raise exception 'Decided ledger entries are final; record an adjustment or appeal';
  end if;
  if (new.member_id, new.points, new.source, new.category, new.reason, new.evidence_url,
      new.task_id, new.activity_id, new.parent_entry_id, new.requested_by, new.created_at)
     is distinct from
     (old.member_id, old.points, old.source, old.category, old.reason, old.evidence_url,
      old.task_id, old.activity_id, old.parent_entry_id, old.requested_by, old.created_at) then
    raise exception 'Only the review decision of a ledger entry can change';
  end if;
  return new;
end;
$$;
create trigger point_ledger_guard before update or delete on public.point_ledger
  for each row execute function public.guard_point_ledger();

-- Members claim points for their own work (pending until reviewed)
create or replace function public.submit_contribution_claim(
  p_points integer, p_category text, p_reason text, p_evidence_url text default null, p_activity_id uuid default null
)
returns uuid
language plpgsql security definer
set search_path = ''
as $$
declare
  v_id uuid;
  max_claim integer;
begin
  if not public.is_active_member() then raise exception 'Only active members can claim contributions'; end if;
  select (value)::text::integer into max_claim from public.site_settings where key = 'points.max_claim';
  if p_points <= 0 or p_points > coalesce(max_claim, 100) then
    raise exception 'Claims must be between 1 and % points', coalesce(max_claim, 100);
  end if;
  if (select count(*) from public.point_ledger where member_id = auth.uid() and status = 'pending' and source = 'claim') >= 10 then
    raise exception 'You have too many claims awaiting review';
  end if;
  insert into public.point_ledger (member_id, points, source, category, reason, evidence_url, activity_id, requested_by)
  values (auth.uid(), p_points, 'claim', p_category, trim(p_reason), nullif(trim(p_evidence_url), ''), p_activity_id, auth.uid())
  returning point_ledger.id into v_id;
  return v_id;
end;
$$;

-- Awarders propose points for someone else (pending until a reviewer approves)
create or replace function public.propose_points(
  p_member_id uuid, p_points integer, p_category text, p_reason text,
  p_evidence_url text default null, p_parent_entry_id uuid default null
)
returns uuid
language plpgsql security definer
set search_path = ''
as $$
declare
  v_id uuid;
  src public.ledger_source := case when p_parent_entry_id is null then 'manual' else 'adjustment' end;
begin
  if not (public.has_permission('points.award') or public.has_permission('points.review')) then
    raise exception 'Permission denied' using errcode = '42501';
  end if;
  if p_member_id = auth.uid() then raise exception 'You cannot award points to yourself'; end if;
  if not public.has_permission('points.review') and not public.coordinates_member(p_member_id) then
    raise exception 'Coordinators can only award points to members of their teams';
  end if;
  if src = 'manual' and p_points < 0 then raise exception 'Use an adjustment for negative points'; end if;
  if p_parent_entry_id is not null and not exists (
       select 1 from public.point_ledger where id = p_parent_entry_id and member_id = p_member_id) then
    raise exception 'Adjustment must reference an entry for the same member';
  end if;
  insert into public.point_ledger (member_id, points, source, category, reason, evidence_url, parent_entry_id, requested_by)
  values (p_member_id, p_points, src, p_category, trim(p_reason), nullif(trim(p_evidence_url), ''), p_parent_entry_id, auth.uid())
  returning point_ledger.id into v_id;
  return v_id;
end;
$$;

create or replace function public.review_points(p_entry_id uuid, p_approve boolean, p_note text default null)
returns void
language plpgsql security definer
set search_path = ''
as $$
declare e public.point_ledger;
begin
  perform public.require_permission('points.review');
  select * into e from public.point_ledger where id = p_entry_id for update;
  if not found then raise exception 'Entry not found'; end if;
  if e.status <> 'pending' then raise exception 'Entry has already been reviewed'; end if;
  if e.member_id = auth.uid() then raise exception 'You cannot approve your own points'; end if;
  if e.requested_by = auth.uid() and e.source in ('manual', 'adjustment') then
    raise exception 'Points you proposed must be approved by another reviewer';
  end if;
  if not p_approve and coalesce(trim(p_note), '') = '' then
    raise exception 'A note is required when rejecting points';
  end if;

  update public.point_ledger
     set status = case when p_approve then 'approved'::public.ledger_status else 'rejected'::public.ledger_status end,
         reviewed_by = auth.uid(), reviewed_at = now(), review_note = nullif(trim(p_note), '')
   where id = p_entry_id;

  perform public.notify(e.member_id,
    case when p_approve then 'points_approved' else 'points_rejected' end,
    case when p_approve then e.points || ' contribution points approved' else 'Contribution not approved' end,
    case when p_approve then e.reason else coalesce(p_note, '') end,
    '/portal/contributions');
end;
$$;

-- Members appeal a rejected entry once
create or replace function public.appeal_points(p_entry_id uuid, p_reason text)
returns uuid
language plpgsql security definer
set search_path = ''
as $$
declare
  e public.point_ledger;
  v_id uuid;
begin
  select * into e from public.point_ledger where id = p_entry_id;
  if not found or e.member_id <> auth.uid() then raise exception 'Entry not found'; end if;
  if e.status <> 'rejected' then raise exception 'Only rejected entries can be appealed'; end if;
  if e.source = 'appeal' then raise exception 'Appeals cannot be appealed again'; end if;
  if exists (select 1 from public.point_ledger where parent_entry_id = e.id and source = 'appeal') then
    raise exception 'This entry has already been appealed';
  end if;
  insert into public.point_ledger (member_id, points, source, category, reason, evidence_url, parent_entry_id, requested_by)
  values (e.member_id, e.points, 'appeal', e.category, trim(p_reason), e.evidence_url, e.id, auth.uid())
  returning point_ledger.id into v_id;
  return v_id;
end;
$$;

-- -----------------------------------------------------------------------------
-- Notifications: mark read
-- -----------------------------------------------------------------------------
create or replace function public.mark_notifications_read(p_ids uuid[] default null)
returns integer
language sql security definer
set search_path = ''
as $$
  with u as (
    update public.notifications set read_at = now()
     where recipient_id = auth.uid() and read_at is null and (p_ids is null or id = any (p_ids))
    returning 1)
  select count(*)::integer from u;
$$;

-- -----------------------------------------------------------------------------
-- Read models (views run as owner; expose only non-sensitive columns)
-- -----------------------------------------------------------------------------

-- Member directory: public profiles for everyone; all active members for signed-in members
create view public.member_directory with (security_barrier) as
select
  p.id, p.full_name, p.handle, p.headline, p.bio, p.avatar_path, p.location, p.expertise,
  p.website_url, p.github_url, p.linkedin_url, p.membership_category, p.joined_at, p.is_public,
  coalesce((select array_agg(mr.role_key order by r.rank desc)
              from public.member_roles mr join public.roles r on r.key = mr.role_key
             where mr.member_id = p.id), '{}') as roles,
  coalesce((select sum(pl.points) from public.point_ledger pl
             where pl.member_id = p.id and pl.status = 'approved'), 0)::integer as points
from public.profiles p
where p.status = 'active'
  and (p.is_public or public.is_active_member());

create view public.team_directory with (security_barrier) as
select
  t.id, t.slug, t.name, t.summary, t.description, t.focus_area, t.is_active, t.created_at,
  (select count(*) from public.team_memberships tm where tm.team_id = t.id)::integer as member_count,
  coalesce((select array_agg(p.full_name order by p.full_name)
              from public.team_memberships tm join public.profiles p on p.id = tm.member_id
             where tm.team_id = t.id and tm.team_role = 'coordinator' and p.status = 'active'
               and (p.is_public or public.is_active_member())), '{}') as coordinators
from public.teams t
where t.is_active or public.has_permission('teams.manage');

-- Aggregate counts for the public homepage
create or replace function public.public_stats()
returns jsonb
language sql stable security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'members',    (select count(*) from public.profiles where status = 'active'),
    'teams',      (select count(*) from public.teams where is_active),
    'activities', (select count(*) from public.activities where is_public and status in ('planned', 'active', 'completed')),
    'articles',   (select count(*) from public.articles where status = 'published')
  );
$$;

-- Approved points balance + rank for the signed-in member
create or replace function public.my_contribution_summary()
returns jsonb
language sql stable security definer
set search_path = ''
as $$
  with totals as (
    select member_id, sum(points) as total
      from public.point_ledger where status = 'approved' group by member_id
  )
  select jsonb_build_object(
    'approved', coalesce((select total from totals where member_id = auth.uid()), 0),
    'pending',  coalesce((select sum(points) from public.point_ledger where member_id = auth.uid() and status = 'pending'), 0),
    'rank',     (select count(*) + 1 from totals where total > coalesce((select total from totals where member_id = auth.uid()), 0)),
    'ranked_members', (select count(*) from totals)
  );
$$;

-- Admin overview counters
create or replace function public.admin_overview()
returns jsonb
language plpgsql stable security definer
set search_path = ''
as $$
begin
  if not (public.has_permission('analytics.view') or public.has_permission('members.view_all')) then
    raise exception 'Permission denied' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'members_active',       (select count(*) from public.profiles where status = 'active'),
    'members_pending',      (select count(*) from public.profiles where status = 'pending'),
    'applications_pending', (select count(*) from public.membership_applications where status = 'pending'),
    'teams',                (select count(*) from public.teams where is_active),
    'tasks_open',           (select count(*) from public.tasks where status in ('open', 'in_progress')),
    'assignments_review',   (select count(*) from public.task_assignments where status = 'submitted'),
    'points_pending',       (select count(*) from public.point_ledger where status = 'pending'),
    'points_approved_30d',  (select coalesce(sum(points), 0) from public.point_ledger where status = 'approved' and reviewed_at > now() - interval '30 days'),
    'messages_new',         (select count(*) from public.contact_messages where status = 'new')
  );
end;
$$;
