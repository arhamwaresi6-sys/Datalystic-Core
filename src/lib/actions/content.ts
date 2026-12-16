'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { requirePermission } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { activitySchema, articleSchema } from '@/lib/validation'
import { fail, fromDb, invalid, ok, str, type ActionState } from './result'

/* ---------- activities ---------- */

export async function saveActivity(_: ActionState, form: FormData): Promise<ActionState> {
  const viewer = await requirePermission('activities.manage')
  const parsed = activitySchema.safeParse(Object.fromEntries(form))
  if (!parsed.success) return invalid(parsed.error)
  const id = str(form, 'id')
  const supabase = await createClient()
  if (id) {
    const { error } = await supabase.from('activities').update(parsed.data).eq('id', id)
    if (error) return fromDb(error, { slug: 'Another activity already uses that web address.' })
    revalidatePath('/activities', 'layout')
    revalidatePath(`/admin/activities/${id}`)
    return ok('Activity saved.')
  }
  const { data, error } = await supabase.from('activities').insert({ ...parsed.data, created_by: viewer.id }).select('id').single()
  if (error) return fromDb(error, { slug: 'Another activity already uses that web address.' })
  revalidatePath('/activities', 'layout')
  redirect(`/admin/activities/${data.id}?created=1`)
}

export async function deleteActivity(_: ActionState, form: FormData): Promise<ActionState> {
  await requirePermission('activities.manage')
  const supabase = await createClient()
  const { error } = await supabase.from('activities').delete().eq('id', str(form, 'id'))
  if (error) return fromDb(error)
  revalidatePath('/activities', 'layout')
  redirect('/admin/activities')
}

const milestone = z.object({
  activity_id: z.string().uuid(),
  title: z.string().trim().min(2, 'Name the milestone').max(160),
  due_date: z.string().trim().transform((v) => v || null),
})

export async function addMilestone(_: ActionState, form: FormData): Promise<ActionState> {
  await requirePermission('activities.manage')
  const parsed = milestone.safeParse(Object.fromEntries(form))
  if (!parsed.success) return invalid(parsed.error)
  const supabase = await createClient()
  const { count } = await supabase.from('milestones').select('id', { count: 'exact', head: true }).eq('activity_id', parsed.data.activity_id)
  const { error } = await supabase.from('milestones').insert({ ...parsed.data, position: count ?? 0 })
  if (error) return fromDb(error)
  revalidatePath(`/admin/activities/${parsed.data.activity_id}`)
  return ok('Milestone added.')
}

export async function toggleMilestone(_: ActionState, form: FormData): Promise<ActionState> {
  await requirePermission('activities.manage')
  const supabase = await createClient()
  const done = str(form, 'done') === 'true'
  const { error } = await supabase.from('milestones').update({ completed_at: done ? new Date().toISOString() : null }).eq('id', str(form, 'id'))
  if (error) return fromDb(error)
  revalidatePath(`/admin/activities/${str(form, 'activity_id')}`)
  return ok(done ? 'Marked done.' : 'Reopened.')
}

/* ---------- articles ---------- */

export async function saveArticle(_: ActionState, form: FormData): Promise<ActionState> {
  const viewer = await requirePermission('content.manage')
  const parsed = articleSchema.safeParse(Object.fromEntries(form))
  if (!parsed.success) return invalid(parsed.error)
  const id = str(form, 'id')
  const supabase = await createClient()
  if (id) {
    const { error } = await supabase.from('articles').update(parsed.data).eq('id', id)
    if (error) return fromDb(error, { slug: 'Another article already uses that web address.' })
    revalidatePath('/articles', 'layout')
    revalidatePath(`/admin/articles/${id}`)
    return ok('Article saved.')
  }
  const { data, error } = await supabase.from('articles').insert({ ...parsed.data, author_id: viewer.id }).select('id').single()
  if (error) return fromDb(error, { slug: 'Another article already uses that web address.' })
  redirect(`/admin/articles/${data.id}?created=1`)
}

export async function setArticleStatus(_: ActionState, form: FormData): Promise<ActionState> {
  await requirePermission('content.manage')
  const status = z.enum(['draft', 'published', 'archived']).safeParse(str(form, 'status'))
  if (!status.success) return fail('Unknown status.')
  const supabase = await createClient()
  const patch: Record<string, unknown> = { status: status.data }
  if (status.data === 'published') {
    const { data } = await supabase.from('articles').select('published_at, body').eq('id', str(form, 'id')).single()
    if (!data?.body?.trim()) return fail('Write the article body before publishing.')
    patch.published_at = data.published_at ?? new Date().toISOString()
  }
  const { error } = await supabase.from('articles').update(patch).eq('id', str(form, 'id'))
  if (error) return fromDb(error)
  revalidatePath('/articles', 'layout')
  revalidatePath('/', 'layout')
  return ok(status.data === 'published' ? 'Published.' : status.data === 'archived' ? 'Archived.' : 'Moved back to draft.')
}

const COVER_TYPES: Record<string, string> = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' }

export async function uploadCover(_: ActionState, form: FormData): Promise<ActionState> {
  await requirePermission('content.manage')
  const file = form.get('cover')
  const id = str(form, 'id')
  if (!(file instanceof File) || file.size === 0) return fail('Choose an image.', { cover: 'Choose an image' })
  const ext = COVER_TYPES[file.type]
  if (!ext) return fail('Use a PNG, JPEG or WebP image.', { cover: 'Unsupported type' })
  if (file.size > 5 * 1024 * 1024) return fail('Images must be 5 MB or smaller.', { cover: 'Too large' })
  const supabase = await createClient()
  const path = `${id}/cover-${Date.now()}.${ext}`
  const { error: upErr } = await supabase.storage.from('article-covers').upload(path, file, { contentType: file.type })
  if (upErr) return fail('Upload failed. Try again.')
  const { error } = await supabase.from('articles').update({ cover_path: path }).eq('id', id)
  if (error) return fromDb(error)
  revalidatePath(`/admin/articles/${id}`)
  return ok('Cover image updated.')
}

export async function deleteArticle(_: ActionState, form: FormData): Promise<ActionState> {
  await requirePermission('content.manage')
  const supabase = await createClient()
  const { error } = await supabase.from('articles').delete().eq('id', str(form, 'id')).neq('status', 'published')
  if (error) return fromDb(error)
  revalidatePath('/admin/articles')
  redirect('/admin/articles')
}
