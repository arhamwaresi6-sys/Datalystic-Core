'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { requireActiveMember, requireStaff } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { claimSchema } from '@/lib/validation'
import { fail, fromDb, invalid, ok, str, type ActionState } from './result'

export async function submitClaim(_: ActionState, form: FormData): Promise<ActionState> {
  await requireActiveMember()
  const parsed = claimSchema.safeParse(Object.fromEntries(form))
  if (!parsed.success) return invalid(parsed.error)
  const supabase = await createClient()
  const { error } = await supabase.rpc('submit_contribution_claim', {
    p_points: parsed.data.points,
    p_category: parsed.data.category,
    p_reason: parsed.data.reason,
    p_evidence_url: parsed.data.evidence_url,
  })
  if (error) return fromDb(error)
  revalidatePath('/portal', 'layout')
  return ok('Claim submitted for review.')
}

export async function appealEntry(_: ActionState, form: FormData): Promise<ActionState> {
  await requireActiveMember()
  const reason = str(form, 'reason')
  if (reason.length < 5) return fail('Explain why the decision should change.', { reason: 'At least 5 characters' })
  const supabase = await createClient()
  const { error } = await supabase.rpc('appeal_points', { p_entry_id: str(form, 'entry_id'), p_reason: reason })
  if (error) return fromDb(error)
  revalidatePath('/portal/contributions')
  return ok('Appeal submitted.')
}

const proposal = claimSchema.extend({
  member_id: z.string().uuid({ message: 'Pick a member' }),
  points: z.coerce.number().int().min(-1000).max(1000).refine((n) => n !== 0, 'Cannot be zero'),
  parent_entry_id: z.string().uuid().or(z.literal('')).transform((v) => v || null),
})

export async function proposePoints(_: ActionState, form: FormData): Promise<ActionState> {
  await requireStaff()
  const parsed = proposal.safeParse(Object.fromEntries(form))
  if (!parsed.success) return invalid(parsed.error)
  const d = parsed.data
  const supabase = await createClient()
  const { error } = await supabase.rpc('propose_points', {
    p_member_id: d.member_id,
    p_points: d.points,
    p_category: d.category,
    p_reason: d.reason,
    p_evidence_url: d.evidence_url,
    p_parent_entry_id: d.parent_entry_id,
  })
  if (error) return fromDb(error)
  revalidatePath('/admin/contributions')
  return ok('Proposed. Another reviewer must approve it.')
}

export async function reviewPoints(_: ActionState, form: FormData): Promise<ActionState> {
  await requireStaff()
  const approve = str(form, 'decision') === 'approve'
  const note = str(form, 'note')
  if (!approve && !note) return fail('Add a note explaining the rejection.', { note: 'Required when rejecting' })
  const supabase = await createClient()
  const { error } = await supabase.rpc('review_points', { p_entry_id: str(form, 'entry_id'), p_approve: approve, p_note: note || null })
  if (error) return fromDb(error)
  revalidatePath('/admin', 'layout')
  return ok(approve ? 'Approved.' : 'Rejected.')
}
