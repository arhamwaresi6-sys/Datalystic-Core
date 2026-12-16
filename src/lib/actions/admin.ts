'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { requirePermission } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { teamSchema } from '@/lib/validation'
import { fail, fromDb, invalid, ok, str, type ActionState } from './result'

/* ---------- applications ---------- */

export async function reviewApplication(_: ActionState, form: FormData): Promise<ActionState> {
  await requirePermission('applications.review')
  const decision = z.enum(['approved', 'rejected', 'waitlisted']).safeParse(str(form, 'decision'))
  if (!decision.success) return fail('Choose a decision.')
  const note = str(form, 'note')
  if (decision.data === 'rejected' && !note) return fail('Add a note for the applicant.', { note: 'Required when rejecting' })
  const supabase = await createClient()
  const { error } = await supabase.rpc('review_membership_application', {
    p_application_id: str(form, 'application_id'),
    p_decision: decision.data,
    p_note: note || null,
  })
  if (error) return fromDb(error)
  revalidatePath('/admin', 'layout')
  return ok(decision.data === 'approved' ? 'Approved — the member has been notified.' : 'Decision recorded and the applicant notified.')
}

/* ---------- members & roles ---------- */

export async function updateMember(_: ActionState, form: FormData): Promise<ActionState> {
  await requirePermission('members.manage')
  const parsed = z.object({
    member_id: z.string().uuid(),
    status: z.enum(['pending', 'active', 'suspended', 'alumni']),
    membership_category: z.enum(['student', 'professional', 'researcher', 'honorary']),
  }).safeParse(Object.fromEntries(form))
  if (!parsed.success) return invalid(parsed.error)
  const supabase = await createClient()
  const { error } = await supabase.rpc('admin_update_member', {
    p_member_id: parsed.data.member_id, p_status: parsed.data.status, p_category: parsed.data.membership_category,
  })
  if (error) return fromDb(error)
  revalidatePath(`/admin/members/${parsed.data.member_id}`)
  return ok('Member updated.')
}

export async function setRole(_: ActionState, form: FormData): Promise<ActionState> {
  await requirePermission('roles.manage')
  const supabase = await createClient()
  const grant = str(form, 'grant') === 'true'
  const { error } = await supabase.rpc('set_member_role', { p_member_id: str(form, 'member_id'), p_role: str(form, 'role'), p_grant: grant })
  if (error) return fromDb(error)
  revalidatePath(`/admin/members/${str(form, 'member_id')}`)
  return ok(grant ? 'Role granted.' : 'Role removed.')
}

/* ---------- teams ---------- */

export async function createTeam(_: ActionState, form: FormData): Promise<ActionState> {
  const viewer = await requirePermission('teams.manage')
  const parsed = teamSchema.safeParse(Object.fromEntries(form))
  if (!parsed.success) return invalid(parsed.error)
  const supabase = await createClient()
  const { data, error } = await supabase.from('teams').insert({ ...parsed.data, created_by: viewer.id }).select('id').single()
  if (error) return fromDb(error, { slug: 'Another team already uses that web address.' })
  revalidatePath('/admin/teams')
  revalidatePath('/teams')
  redirect(`/admin/teams/${data.id}`)
}

export async function updateTeam(_: ActionState, form: FormData): Promise<ActionState> {
  await requirePermission('teams.manage')
  const parsed = teamSchema.safeParse(Object.fromEntries(form))
  if (!parsed.success) return invalid(parsed.error)
  const supabase = await createClient()
  const { error } = await supabase.from('teams').update(parsed.data).eq('id', str(form, 'id'))
  if (error) return fromDb(error, { slug: 'Another team already uses that web address.' })
  revalidatePath('/teams', 'layout')
  revalidatePath(`/admin/teams/${str(form, 'id')}`)
  return ok('Team saved.')
}

export async function setTeamMember(_: ActionState, form: FormData): Promise<ActionState> {
  await requirePermission('teams.manage')
  const member = str(form, 'member_id')
  if (!member) return fail('Pick a member.', { member_id: 'Pick a member' })
  const role = str(form, 'team_role') === 'coordinator' ? 'coordinator' : 'member'
  const supabase = await createClient()
  const { error } = await supabase.rpc('set_team_member', { p_team_id: str(form, 'team_id'), p_member_id: member, p_role: role })
  if (error) return fromDb(error)
  revalidatePath(`/admin/teams/${str(form, 'team_id')}`)
  return ok(role === 'coordinator' ? 'Coordinator set.' : 'Member added.')
}

export async function removeTeamMember(_: ActionState, form: FormData): Promise<ActionState> {
  await requirePermission('teams.manage')
  const supabase = await createClient()
  const { error } = await supabase.rpc('remove_team_member', { p_team_id: str(form, 'team_id'), p_member_id: str(form, 'member_id') })
  if (error) return fromDb(error)
  revalidatePath(`/admin/teams/${str(form, 'team_id')}`)
  return ok('Removed from team.')
}

/* ---------- contact messages ---------- */

export async function setMessageStatus(_: ActionState, form: FormData): Promise<ActionState> {
  await requirePermission('messages.view')
  const status = z.enum(['new', 'read', 'archived']).safeParse(str(form, 'status'))
  if (!status.success) return fail('Unknown status.')
  const supabase = await createClient()
  const { error } = await supabase.from('contact_messages').update({ status: status.data }).eq('id', str(form, 'id'))
  if (error) return fromDb(error)
  revalidatePath('/admin/messages')
  return ok('Updated.')
}
