'use server'

import { revalidatePath } from 'next/cache'
import { requireViewer } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { applicationSchema, profileSchema } from '@/lib/validation'
import { fail, fromDb, invalid, ok, type ActionState } from './result'

export async function updateProfile(_: ActionState, form: FormData): Promise<ActionState> {
  const viewer = await requireViewer()
  const parsed = profileSchema.safeParse(Object.fromEntries(form))
  if (!parsed.success) return invalid(parsed.error)
  const supabase = await createClient()
  const { error } = await supabase.from('profiles').update(parsed.data).eq('id', viewer.id)
  if (error) return fromDb(error, { handle: 'That handle is already taken.' })
  revalidatePath('/portal', 'layout')
  revalidatePath('/people')
  return ok('Profile saved.')
}

const AVATAR_TYPES: Record<string, string> = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' }

export async function uploadAvatar(_: ActionState, form: FormData): Promise<ActionState> {
  const viewer = await requireViewer()
  const file = form.get('avatar')
  if (!(file instanceof File) || file.size === 0) return fail('Choose an image to upload.', { avatar: 'Choose an image' })
  const ext = AVATAR_TYPES[file.type]
  if (!ext) return fail('Use a PNG, JPEG or WebP image.', { avatar: 'Unsupported file type' })
  if (file.size > 2 * 1024 * 1024) return fail('Images must be 2 MB or smaller.', { avatar: 'Too large' })

  const supabase = await createClient()
  const path = `${viewer.id}/avatar-${Date.now()}.${ext}`
  const { error: upErr } = await supabase.storage.from('avatars').upload(path, file, { contentType: file.type, upsert: false })
  if (upErr) return fail('Upload failed. Try again.')

  const old = viewer.profile.avatar_path
  const { error } = await supabase.from('profiles').update({ avatar_path: path }).eq('id', viewer.id)
  if (error) return fromDb(error)
  if (old) await supabase.storage.from('avatars').remove([old])
  revalidatePath('/portal', 'layout')
  return ok('Photo updated.')
}

export async function submitApplication(_: ActionState, form: FormData): Promise<ActionState> {
  await requireViewer()
  const parsed = applicationSchema.safeParse(Object.fromEntries(form))
  if (!parsed.success) return invalid(parsed.error)
  const d = parsed.data
  const supabase = await createClient()
  const { error } = await supabase.rpc('submit_membership_application', {
    p_full_name: d.full_name,
    p_affiliation: d.affiliation,
    p_category: d.membership_category,
    p_experience: d.experience_level,
    p_interests: d.interests,
    p_motivation: d.motivation,
    p_portfolio_url: d.portfolio_url,
  })
  if (error) return fromDb(error)
  revalidatePath('/portal', 'layout')
  return ok('Application submitted. We’ll notify you when the council has reviewed it.')
}

export async function markNotificationsRead(_: ActionState, form: FormData): Promise<ActionState> {
  await requireViewer()
  const id = form.get('id')
  const supabase = await createClient()
  const { error } = await supabase.rpc('mark_notifications_read', { p_ids: typeof id === 'string' && id ? [id] : null })
  if (error) return fromDb(error)
  revalidatePath('/portal', 'layout')
  return ok('Marked as read.')
}
