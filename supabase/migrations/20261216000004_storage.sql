-- =============================================================================
-- DATALYSTIC CORE — 0004 Storage buckets and object policies
-- Paths are always "<owner uuid>/<file>" for member-owned buckets.
-- =============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('avatars',        'avatars',        true,  2097152,  array['image/png', 'image/jpeg', 'image/webp']),
  ('article-covers', 'article-covers', true,  5242880,  array['image/png', 'image/jpeg', 'image/webp']),
  ('submissions',    'submissions',    false, 52428800, null)
on conflict (id) do nothing;

-- Avatars: public read, members write only inside their own folder
create policy "avatars: public read" on storage.objects for select
  using (bucket_id = 'avatars');
create policy "avatars: owner insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "avatars: owner update" on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "avatars: owner delete" on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

-- Article covers: public read, editors write
create policy "covers: public read" on storage.objects for select
  using (bucket_id = 'article-covers');
create policy "covers: editors write" on storage.objects for insert to authenticated
  with check (bucket_id = 'article-covers' and public.has_permission('content.manage'));
create policy "covers: editors update" on storage.objects for update to authenticated
  using (bucket_id = 'article-covers' and public.has_permission('content.manage'));
create policy "covers: editors delete" on storage.objects for delete to authenticated
  using (bucket_id = 'article-covers' and public.has_permission('content.manage'));

-- Submissions: private. Owner uploads into own folder; owner, task managers
-- and assigned reviewers can read. Files are never overwritten or deleted by
-- members (versions are new objects).
create policy "submissions: owner upload" on storage.objects for insert to authenticated
  with check (
    bucket_id = 'submissions'
    and (storage.foldername(name))[1] = auth.uid()::text
    and public.is_active_member()
  );
create policy "submissions: authorised read" on storage.objects for select to authenticated
  using (
    bucket_id = 'submissions' and (
      (storage.foldername(name))[1] = auth.uid()::text
      or exists (
        select 1 from public.submissions s
        join public.task_assignments a on a.id = s.assignment_id
        where s.storage_path = objects.name and public.can_manage_task(a.task_id))
      or exists (
        select 1 from public.submissions s
        join public.review_assignments r on r.submission_id = s.id
        where s.storage_path = objects.name and r.reviewer_id = auth.uid())
    )
  );
