'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { canManageTasks, requireActiveMember, requireStaff } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { taskSchema } from '@/lib/validation'
import { fail, fromDb, invalid, ok, str, type ActionState } from './result'

/* ---------- members ---------- */

const memberMove = z.object({
  assignment_id: z.string().uuid(),
  status: z.enum(['in_progress', 'submitted']),
  note: z.string().trim().max(2000).optional(),
})

export async function updateMyAssignment(_: ActionState, form: FormData): Promise<ActionState> {
  await requireActiveMember()
  const parsed = memberMove.safeParse(Object.fromEntries(form))
  if (!parsed.success) return invalid(parsed.error)
  const supabase = await createClient()
  const { error } = await supabase.rpc('update_my_assignment', {
    p_assignment_id: parsed.data.assignment_id,
    p_status: parsed.data.status,
    p_note: parsed.data.note ?? null,
  })
  if (error) return fromDb(error)
  revalidatePath('/portal', 'layout')
  return ok(parsed.data.status === 'submitted' ? 'Submitted for review.' : 'Marked as in progress.')
}

/* ---------- managers & coordinators ---------- */

async function requireTaskManager() {
  const viewer = await requireStaff()
  if (!canManageTasks(viewer)) redirect('/admin?denied=1')
  return viewer
}

export async function createTask(_: ActionState, form: FormData): Promise<ActionState> {
  const viewer = await requireTaskManager()
  const parsed = taskSchema.safeParse(Object.fromEntries(form))
  if (!parsed.success) return invalid(parsed.error)
  if (!viewer.can('tasks.manage') && (!parsed.data.team_id || !viewer.coordinatesTeams.includes(parsed.data.team_id))) {
    return fail('Choose one of the teams you coordinate.', { team_id: 'Pick your team' })
  }
  const supabase = await createClient()
  const { data, error } = await supabase.from('tasks').insert({ ...parsed.data, created_by: viewer.id }).select('id').single()
  if (error) return fromDb(error)
  revalidatePath('/admin/tasks')
  redirect(`/admin/tasks/${data.id}`)
}

export async function updateTask(_: ActionState, form: FormData): Promise<ActionState> {
  await requireTaskManager()
  const id = z.string().uuid().safeParse(str(form, 'id'))
  const parsed = taskSchema.extend({ status: z.enum(['open', 'in_progress', 'completed', 'cancelled']) }).safeParse(Object.fromEntries(form))
  if (!id.success) return fail('Missing task.')
  if (!parsed.success) return invalid(parsed.error)
  const supabase = await createClient()
  const { data, error } = await supabase.from('tasks').update(parsed.data).eq('id', id.data).select('id')
  if (error) return fromDb(error)
  if (!data?.length) return fail('You can’t edit this task.')
  revalidatePath(`/admin/tasks/${id.data}`)
  return ok('Task saved.')
}

export async function assignTask(_: ActionState, form: FormData): Promise<ActionState> {
  await requireTaskManager()
  const taskId = str(form, 'task_id')
  const members = form.getAll('member_ids').filter((v): v is string => typeof v === 'string' && v.length > 0)
  if (!members.length) return fail('Pick at least one member.', { member_ids: 'Pick at least one member' })
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('assign_task', { p_task_id: taskId, p_member_ids: members })
  if (error) return fromDb(error)
  revalidatePath(`/admin/tasks/${taskId}`)
  return ok(data === 0 ? 'Those members were already assigned.' : `Assigned ${data} ${data === 1 ? 'member' : 'members'}.`)
}

export async function unassignTask(_: ActionState, form: FormData): Promise<ActionState> {
  await requireTaskManager()
  const supabase = await createClient()
  const { error } = await supabase.rpc('unassign_task', { p_assignment_id: str(form, 'assignment_id') })
  if (error) return fromDb(error)
  revalidatePath(`/admin/tasks/${str(form, 'task_id')}`)
  return ok('Removed.')
}

const review = z.object({
  assignment_id: z.string().uuid(),
  decision: z.enum(['approved', 'changes_requested']),
  note: z.string().trim().max(2000).optional(),
})

export async function reviewAssignment(_: ActionState, form: FormData): Promise<ActionState> {
  await requireTaskManager()
  const parsed = review.safeParse(Object.fromEntries(form))
  if (!parsed.success) return invalid(parsed.error)
  if (parsed.data.decision === 'changes_requested' && !parsed.data.note) {
    return fail('Explain what needs to change.', { note: 'Required when requesting changes' })
  }
  const supabase = await createClient()
  const { error } = await supabase.rpc('review_assignment', {
    p_assignment_id: parsed.data.assignment_id,
    p_decision: parsed.data.decision,
    p_note: parsed.data.note ?? null,
  })
  if (error) return fromDb(error)
  revalidatePath('/admin', 'layout')
  return ok(parsed.data.decision === 'approved' ? 'Approved. Points were added to the ledger.' : 'Changes requested.')
}
