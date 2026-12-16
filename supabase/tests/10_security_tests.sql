-- =============================================================================
-- DATALYSTIC CORE — database security & workflow tests
-- Run with: ./supabase/tests/run.sh   (creates a throwaway database)
-- Each block acts as a specific user via the JWT claim + API role, exactly as
-- PostgREST does on Supabase, then asserts what that user can and cannot do.
-- =============================================================================
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = warning;

create schema tests;
grant usage on schema tests to anon, authenticated;
create table tests.results (n serial, name text, passed boolean, detail text);
grant all on tests.results to anon, authenticated;
grant usage on sequence tests.results_n_seq to anon, authenticated;

create function tests.ok(cond boolean, name text) returns void language plpgsql as $$
begin insert into tests.results (name, passed, detail) values (name, coalesce(cond, false), null); end $$;

create function tests.denied(stmt text, name text, pattern text default null) returns void language plpgsql as $$
begin
  execute stmt;
  insert into tests.results (name, passed, detail) values (name, false, 'statement succeeded');
exception when others then
  insert into tests.results (name, passed, detail)
  values (name, pattern is null or sqlerrm ilike '%' || pattern || '%', sqlerrm);
end $$;

create function tests.allowed(stmt text, name text) returns void language plpgsql as $$
begin
  execute stmt;
  insert into tests.results (name, passed, detail) values (name, true, null);
exception when others then
  insert into tests.results (name, passed, detail) values (name, false, sqlerrm);
end $$;

create function tests.count_is(q text, expected bigint, name text) returns void language plpgsql as $$
declare got bigint;
begin
  execute 'select count(*) from (' || q || ') x' into got;
  insert into tests.results (name, passed, detail) values (name, got = expected, format('expected %s, got %s', expected, got));
exception when others then
  insert into tests.results (name, passed, detail) values (name, false, sqlerrm);
end $$;
grant execute on all functions in schema tests to anon, authenticated;

-- Fixed identities
\set admin    '''00000000-0000-0000-0000-00000000000a'''
\set exec     '''00000000-0000-0000-0000-00000000000e'''
\set coord    '''00000000-0000-0000-0000-00000000000c'''
\set m1       '''00000000-0000-0000-0000-000000000001'''
\set m2       '''00000000-0000-0000-0000-000000000002'''
\set reviewer '''00000000-0000-0000-0000-00000000000f'''
\set pending  '''00000000-0000-0000-0000-00000000000b'''

-- ---------------------------------------------------------------- sign-up
insert into auth.users (id, email, raw_user_meta_data) values
  (:admin,    'admin@example.test',    '{"full_name":"Ada Admin"}'),
  (:exec,     'exec@example.test',     '{"full_name":"Eve Exec"}'),
  (:coord,    'coord@example.test',    '{"full_name":"Cy Coord"}'),
  (:m1,       'm1@example.test',       '{"full_name":"Mia One"}'),
  (:m2,       'm2@example.test',       '{"full_name":"Max Two"}'),
  (:reviewer, 'reviewer@example.test', '{"full_name":"Rae Reviewer"}'),
  (:pending,  'pending@example.test',  '{}');

select tests.ok((select count(*) = 7 from public.profiles where status = 'pending'), 'signup trigger creates pending profiles');
select tests.ok((select full_name = 'Mia One' from public.profiles where id = :m1), 'signup copies full_name metadata');
select public.bootstrap_admin('admin@example.test');
select tests.ok(public.has_permission('audit.view', :admin), 'bootstrap_admin grants administrator');

-- ---------------------------------------------------------------- anon
select set_config('request.jwt.claim.sub', '', false);
select set_config('request.jwt.claim.sub', '', false);
set role anon;
select tests.count_is('select * from public.roles', 5, 'anon reads roles');
select tests.denied('select * from public.profiles', 'anon cannot read profiles table', 'permission denied');
select tests.denied('select * from public.audit_logs', 'anon cannot read audit log', 'permission denied');
select tests.count_is('select * from public.member_directory', 0, 'anon sees no private members in directory');
select tests.denied($$select public.submit_contribution_claim(10, 'general', 'anon tries a claim')$$, 'anon cannot execute workflows', 'permission denied');
select tests.allowed($$insert into public.contact_messages (name, email, subject, message) values ('Visitor', 'v@example.test', 'Hello there', 'I would like to know more.')$$, 'anon can send contact message');
select tests.denied($$insert into public.contact_messages (name, email, subject, message) values ('V', 'not-an-email', 'Hi', 'short')$$, 'contact message validation enforced', 'violates check');
select tests.denied('select * from public.contact_messages', 'anon cannot read contact messages back', 'permission denied');
select (public.public_stats() ->> 'members')::int as members \gset
select tests.ok(:members = 1, 'public_stats counts active members only');
reset role;

-- ---------------------------------------------------------------- applications
select set_config('request.jwt.claim.sub', :m1, false);
set role authenticated;
select tests.allowed($$select public.submit_membership_application('Mia One', 'University Lab', 'researcher', 'intermediate', array['nlp','statistics'], repeat('I want to contribute to open data science research. ', 3))$$, 'pending user submits application');
select tests.denied($$select public.submit_membership_application('Mia One', '', 'student', 'beginner', '{}', repeat('Second application attempt with enough characters. ', 2))$$, 'duplicate open application blocked', 'already have an application');
select tests.denied($$select public.submit_membership_application('Mia One', '', 'student', 'beginner', '{}', 'too short')$$, 'motivation length validated');
select tests.denied($$select public.review_membership_application((select id from public.membership_applications limit 1), 'approved')$$, 'applicant cannot approve applications', 'permission denied');
select tests.count_is('select * from public.profiles', 1, 'pending user reads only own profile');
reset role;

-- every other test user applies
do $$
declare u uuid;
begin
  foreach u in array array['00000000-0000-0000-0000-00000000000e','00000000-0000-0000-0000-00000000000c',
                           '00000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-00000000000f']::uuid[] loop
    perform set_config('request.jwt.claim.sub', u::text, false);
    perform public.submit_membership_application('Applicant', '', 'student', 'beginner', '{}',
      'I would love to join and contribute to community projects and learning.');
  end loop;
end $$;

select set_config('request.jwt.claim.sub', :admin, false);
set role authenticated;
select tests.allowed($$select public.review_membership_application(id, 'approved', 'Welcome') from public.membership_applications where status = 'pending'$$, 'admin approves applications');
select tests.ok((select count(*) = 6 from public.profiles where status = 'active'), 'approval activates members');
select tests.ok(public.has_role('member', '00000000-0000-0000-0000-000000000001'), 'approval grants member role');
select tests.denied($$select public.review_membership_application(id, 'rejected', 'x') from public.membership_applications limit 1$$, 'decided applications are final', 'already been decided');

-- roles
select tests.allowed($$select public.set_member_role('00000000-0000-0000-0000-00000000000e', 'executive_council', true)$$, 'admin grants executive council');
select tests.allowed($$select public.set_member_role('00000000-0000-0000-0000-00000000000f', 'reviewer', true)$$, 'admin grants reviewer');
select tests.denied($$select public.set_member_role('00000000-0000-0000-0000-00000000000b', 'reviewer', true)$$, 'roles only for active members', 'only active');
select tests.denied($$select public.set_member_role('00000000-0000-0000-0000-00000000000a', 'administrator', false)$$, 'admin cannot drop own admin role', 'own administrator');
reset role;

select set_config('request.jwt.claim.sub', :exec, false);
set role authenticated;
select tests.denied($$select public.set_member_role('00000000-0000-0000-0000-000000000002', 'administrator', true)$$, 'executive cannot grant roles', 'permission denied');
select tests.allowed($$select public.admin_overview()$$, 'executive sees admin overview');
reset role;

-- ---------------------------------------------------------------- profiles
select set_config('request.jwt.claim.sub', :m1, false);
set role authenticated;
select tests.allowed($$update public.profiles set headline = 'Data scientist', handle = 'mia-one', is_public = true where id = auth.uid()$$, 'member edits own profile');
select tests.denied($$update public.profiles set status = 'active' where id = auth.uid()$$, 'member cannot change own status', 'permission denied');
select tests.denied($$update public.profiles set handle = 'Bad Handle!' where id = auth.uid()$$, 'handle format validated', 'violates check');
update public.profiles set headline = 'hacked' where id = '00000000-0000-0000-0000-000000000002';
reset role;
select tests.ok((select headline = '' from public.profiles where id = :m2), 'member cannot edit another profile');
select tests.ok((select (select count(*) from public.audit_logs where entity_type = 'profiles') >= 6), 'status changes are audited');

select set_config('request.jwt.claim.sub', '', false);
set role anon;
select tests.count_is('select * from public.member_directory', 1, 'anon directory shows only public profiles');
reset role;

-- ---------------------------------------------------------------- teams
select set_config('request.jwt.claim.sub', :m1, false);
set role authenticated;
select tests.denied($$insert into public.teams (slug, name, created_by) values ('rogue', 'Rogue', auth.uid())$$, 'member cannot create teams', 'row-level security');
reset role;

select set_config('request.jwt.claim.sub', :exec, false);
set role authenticated;
select tests.allowed($$insert into public.teams (slug, name, summary, focus_area, created_by) values ('machine-learning', 'Machine Learning', 'Applied ML projects', 'ML', auth.uid())$$, 'executive creates team');
select tests.allowed($$select public.set_team_member((select id from public.teams where slug = 'machine-learning'), '00000000-0000-0000-0000-00000000000c', 'coordinator')$$, 'assign coordinator');
select tests.allowed($$select public.set_team_member((select id from public.teams where slug = 'machine-learning'), '00000000-0000-0000-0000-000000000001', 'member')$$, 'add team member');
select tests.denied($$select public.set_team_member((select id from public.teams where slug = 'machine-learning'), '00000000-0000-0000-0000-00000000000b', 'member')$$, 'pending users cannot join teams', 'only active');
reset role;
select tests.ok(public.has_role('team_coordinator', :coord), 'coordinator role granted with team assignment');

-- ---------------------------------------------------------------- tasks
select set_config('request.jwt.claim.sub', :coord, false);
set role authenticated;
select tests.allowed($$insert into public.tasks (title, description, team_id, points, priority, due_at, created_by) values ('Clean survey dataset', 'Deduplicate and document', (select id from public.teams where slug = 'machine-learning'), 25, 'high', now() + interval '7 days', auth.uid())$$, 'coordinator creates team task');
select tests.denied($$insert into public.tasks (title, created_by) values ('Global task', auth.uid())$$, 'coordinator cannot create tasks outside their team', 'row-level security');
select tests.allowed($$select public.assign_task((select id from public.tasks where title = 'Clean survey dataset'), array['00000000-0000-0000-0000-000000000001']::uuid[])$$, 'coordinator assigns team member');
select tests.denied($$select public.assign_task((select id from public.tasks where title = 'Clean survey dataset'), array['00000000-0000-0000-0000-000000000002']::uuid[])$$, 'coordinator cannot assign non-team member', 'own team');
reset role;

select set_config('request.jwt.claim.sub', :m2, false);
set role authenticated;
select tests.count_is('select * from public.tasks', 0, 'non-team member cannot see team task');
select tests.count_is('select * from public.task_assignments', 0, 'non-team member cannot see assignments');
reset role;

select set_config('request.jwt.claim.sub', :m1, false);
set role authenticated;
select tests.count_is('select * from public.tasks', 1, 'assignee sees task');
select tests.count_is('select * from public.notifications', 3, 'assignee notified (approval, team, task)');
select tests.denied($$select public.update_my_assignment((select id from public.task_assignments limit 1), 'approved')$$, 'member cannot approve own assignment', 'cannot move');
select tests.allowed($$select public.update_my_assignment((select id from public.task_assignments limit 1), 'in_progress')$$, 'member starts task');
select tests.allowed($$select public.update_my_assignment((select id from public.task_assignments limit 1), 'submitted', 'Done, see notebook')$$, 'member submits task');
select tests.denied($$select public.review_assignment((select id from public.task_assignments limit 1), 'approved')$$, 'member cannot review own work', 'permission denied');
reset role;

select set_config('request.jwt.claim.sub', :coord, false);
set role authenticated;
select tests.allowed($$select public.review_assignment((select id from public.task_assignments limit 1), 'approved', 'Great work')$$, 'coordinator approves submitted work');
select tests.ok((select status = 'completed' from public.tasks where title = 'Clean survey dataset'), 'task completes when all assignees approved');
reset role;
select tests.ok((select points = 25 and status = 'approved' and reviewed_by = :coord from public.point_ledger where member_id = :m1 and source = 'task'), 'approval writes ledger entry');

-- ---------------------------------------------------------------- ledger
select tests.denied($$update public.point_ledger set points = 999$$, 'ledger entries immutable (even for owner)', 'final');
select tests.denied($$delete from public.point_ledger$$, 'ledger entries cannot be deleted', 'cannot be deleted');
select tests.denied($$insert into public.point_ledger (member_id, points, source, reason, status, reviewed_by, reviewed_at) values ('00000000-0000-0000-0000-000000000001', 5, 'manual', 'self approval attempt', 'approved', '00000000-0000-0000-0000-000000000001', now())$$, 'DB constraint blocks self-approval', 'ledger_no_self_approval');

select set_config('request.jwt.claim.sub', :m1, false);
set role authenticated;
select tests.denied($$insert into public.point_ledger (member_id, points, source, reason) values (auth.uid(), 500, 'claim', 'direct insert attempt')$$, 'members cannot insert ledger rows directly', 'permission denied');
select tests.allowed($$select public.submit_contribution_claim(15, 'mentoring', 'Ran the Python study circle', 'https://example.test/notes')$$, 'member submits claim');
select tests.denied($$select public.submit_contribution_claim(5000, 'mentoring', 'Way too many points')$$, 'claim size capped', 'between 1 and');
select tests.denied($$select public.review_points((select id from public.point_ledger where source = 'claim' limit 1), true)$$, 'member cannot approve own claim', 'permission denied');
select (public.my_contribution_summary() ->> 'approved')::int as m1_points \gset
select tests.ok(:m1_points = 25, 'summary counts only approved points');
reset role;

select set_config('request.jwt.claim.sub', :m2, false);
set role authenticated;
select tests.count_is('select * from public.point_ledger', 0, 'members cannot see others'' ledger');
select tests.denied($$select public.propose_points('00000000-0000-0000-0000-000000000001', 10, 'general', 'friendly bonus')$$, 'plain member cannot award points', 'permission denied');
reset role;

select set_config('request.jwt.claim.sub', :exec, false);
set role authenticated;
select tests.allowed($$select public.submit_contribution_claim(10, 'organising', 'Organised the onboarding call')$$, 'executive submits own claim');
select tests.denied($$select public.review_points((select id from public.point_ledger where member_id = auth.uid() limit 1), true)$$, 'executive cannot approve own claim', 'own points');
select tests.denied($$select public.review_points((select id from public.point_ledger where source = 'claim' and member_id = '00000000-0000-0000-0000-000000000001'), false)$$, 'rejection requires a note', 'note is required');
select tests.allowed($$select public.review_points((select id from public.point_ledger where source = 'claim' and member_id = '00000000-0000-0000-0000-000000000001'), false, 'Please add evidence of attendance')$$, 'executive rejects claim with note');
reset role;

select set_config('request.jwt.claim.sub', :admin, false);
set role authenticated;
select tests.allowed($$select public.propose_points('00000000-0000-0000-0000-000000000002', 30, 'research', 'Literature review for ML team')$$, 'admin proposes points');
select tests.denied($$select public.review_points((select id from public.point_ledger where member_id = '00000000-0000-0000-0000-000000000002'), true)$$, 'proposer cannot approve own proposal', 'another reviewer');
select tests.denied($$select public.propose_points(auth.uid(), 30, 'research', 'Self award attempt')$$, 'cannot award points to self', 'yourself');
select tests.allowed($$select public.review_points((select id from public.point_ledger where member_id = '00000000-0000-0000-0000-00000000000e'), true, 'Thanks')$$, 'admin approves executive claim');
reset role;

select set_config('request.jwt.claim.sub', :exec, false);
set role authenticated;
select tests.allowed($$select public.review_points((select id from public.point_ledger where member_id = '00000000-0000-0000-0000-000000000002'), true)$$, 'second reviewer approves proposal');
reset role;

select set_config('request.jwt.claim.sub', :m1, false);
set role authenticated;
select tests.allowed($$select public.appeal_points((select id from public.point_ledger where status = 'rejected'), 'Attendance sheet now attached to the notes page')$$, 'member appeals rejection');
select tests.denied($$select public.appeal_points((select id from public.point_ledger where status = 'rejected'), 'Second appeal attempt here')$$, 'only one appeal per entry', 'already been appealed');
reset role;

select set_config('request.jwt.claim.sub', :coord, false);
set role authenticated;
select tests.count_is($$select * from public.point_ledger where member_id = '00000000-0000-0000-0000-000000000001'$$, 3, 'coordinator sees team member ledger');
select tests.count_is($$select * from public.point_ledger where member_id = '00000000-0000-0000-0000-000000000002'$$, 0, 'coordinator cannot see non-team ledger');
select tests.denied($$select public.propose_points('00000000-0000-0000-0000-000000000002', 10, 'general', 'outside my team')$$, 'coordinator cannot award outside team', 'their teams');
select tests.allowed($$select public.propose_points('00000000-0000-0000-0000-000000000001', 10, 'general', 'Helped onboard new team members')$$, 'coordinator proposes points for team member');
select tests.denied($$select public.review_points((select id from public.point_ledger where status = 'pending' limit 1), true)$$, 'coordinator cannot approve points', 'permission denied');
select tests.count_is($$select * from public.profiles$$, 2, 'coordinator reads own + team member profiles only');
reset role;

-- ---------------------------------------------------------------- content
select set_config('request.jwt.claim.sub', :exec, false);
set role authenticated;
select tests.allowed($$insert into public.articles (slug, title, excerpt, body, author_id) values ('feature-scaling', 'Why feature scaling matters', 'A short primer', 'Body text', auth.uid())$$, 'executive drafts article');
select tests.denied($$update public.articles set status = 'published' where slug = 'feature-scaling'$$, 'publishing requires published_at', 'articles_published_at');
reset role;
select set_config('request.jwt.claim.sub', '', false);
set role anon;
select tests.count_is('select * from public.articles', 0, 'drafts hidden from public');
reset role;
select set_config('request.jwt.claim.sub', :exec, false);
set role authenticated;
select tests.allowed($$update public.articles set status = 'published', published_at = now() where slug = 'feature-scaling'$$, 'executive publishes article');
select tests.allowed($$insert into public.activities (slug, title, kind, status, created_by) values ('intro-workshop', 'Intro to pandas', 'workshop', 'planned', auth.uid())$$, 'executive creates activity');
select tests.allowed($$insert into public.activities (slug, title, kind, status, created_by) values ('draft-thing', 'Draft activity', 'event', 'draft', auth.uid())$$, 'executive creates draft activity');
reset role;
select set_config('request.jwt.claim.sub', '', false);
set role anon;
select tests.count_is('select * from public.articles', 1, 'published article visible to public');
select tests.count_is('select * from public.activities', 1, 'only non-draft activities public');
select tests.denied($$update public.articles set title = 'Defaced'$$, 'anon cannot edit articles', 'permission denied');
reset role;
select set_config('request.jwt.claim.sub', :m1, false);
set role authenticated;
update public.articles set title = 'Defaced by member';
reset role;
select tests.ok((select title = 'Why feature scaling matters' from public.articles), 'members cannot edit articles');

-- ---------------------------------------------------------------- notifications & audit
select set_config('request.jwt.claim.sub', :m1, false);
set role authenticated;
select tests.ok(public.mark_notifications_read() > 0, 'member marks own notifications read');
select tests.denied($$update public.notifications set title = 'changed'$$, 'notification content immutable', 'permission denied');
select tests.count_is('select * from public.audit_logs', 0, 'members cannot read audit log');
select tests.denied($$insert into public.audit_logs (action, entity_type) values ('fake', 'x')$$, 'nobody can forge audit entries', 'permission denied');
reset role;
select set_config('request.jwt.claim.sub', :admin, false);
set role authenticated;
select tests.ok((select count(*) > 20 from public.audit_logs), 'admin reads audit log');
select tests.count_is('select * from public.contact_messages', 1, 'admin reads contact messages');
reset role;

-- ---------------------------------------------------------------- storage
select set_config('request.jwt.claim.sub', :m1, false);
set role authenticated;
select tests.allowed($$insert into storage.objects (bucket_id, name, owner) values ('avatars', '00000000-0000-0000-0000-000000000001/avatar.png', auth.uid())$$, 'member uploads own avatar');
select tests.denied($$insert into storage.objects (bucket_id, name, owner) values ('avatars', '00000000-0000-0000-0000-000000000002/avatar.png', auth.uid())$$, 'member cannot write another avatar folder', 'row-level security');
select tests.denied($$insert into storage.objects (bucket_id, name, owner) values ('article-covers', 'cover.png', auth.uid())$$, 'member cannot upload article covers', 'row-level security');
select tests.allowed($$insert into storage.objects (bucket_id, name, owner) values ('submissions', '00000000-0000-0000-0000-000000000001/report-v1.pdf', auth.uid())$$, 'member uploads own submission file');
reset role;
select set_config('request.jwt.claim.sub', :m2, false);
set role authenticated;
select tests.count_is($$select * from storage.objects where bucket_id = 'submissions'$$, 0, 'other members cannot read submission files');
reset role;

-- ---------------------------------------------------------------- suspension
select set_config('request.jwt.claim.sub', :admin, false);
set role authenticated;
select tests.denied($$select public.admin_update_member(auth.uid(), 'suspended', 'professional')$$, 'admin cannot suspend self', 'your own account');
select tests.allowed($$select public.admin_update_member('00000000-0000-0000-0000-00000000000e', 'suspended', 'professional')$$, 'admin suspends member');
reset role;
select tests.ok(not public.has_permission('points.review', :exec), 'suspended member loses all permissions');

-- ---------------------------------------------------------------- report
\set QUIET 0
select n, case when passed then 'PASS' else 'FAIL' end as result, name, case when not passed then detail end as detail
from tests.results order by n;
select count(*) filter (where passed) as passed, count(*) filter (where not passed) as failed from tests.results;
