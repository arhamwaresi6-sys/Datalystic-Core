import 'server-only'
import { createClient } from '@/lib/supabase/server'
import type { LedgerEntry, MembershipApplication, Notification, Task, TaskAssignment } from '@/types/db'

export type MyAssignment = TaskAssignment & { tasks: Task & { teams: { name: string; slug: string } | null } }

export async function unreadCount(userId: string) {
  const supabase = await createClient()
  const { count } = await supabase.from('notifications').select('id', { count: 'exact', head: true }).eq('recipient_id', userId).is('read_at', null)
  return count ?? 0
}

export async function myAssignments(userId: string) {
  const supabase = await createClient()
  const { data } = await supabase
    .from('task_assignments')
    .select('*, tasks(*, teams(name, slug))')
    .eq('member_id', userId)
    .order('assigned_at', { ascending: false })
  return (data ?? []) as MyAssignment[]
}

export async function myAssignmentForTask(userId: string, taskId: string) {
  const supabase = await createClient()
  const { data } = await supabase
    .from('task_assignments')
    .select('*, tasks(*, teams(name, slug))')
    .eq('member_id', userId)
    .eq('task_id', taskId)
    .maybeSingle()
  return data as MyAssignment | null
}

export async function myLedger(userId: string) {
  const supabase = await createClient()
  const { data } = await supabase.from('point_ledger').select('*').eq('member_id', userId).order('created_at', { ascending: false })
  return (data ?? []) as LedgerEntry[]
}

export async function myContributionSummary() {
  const supabase = await createClient()
  const { data } = await supabase.rpc('my_contribution_summary')
  return (data ?? { approved: 0, pending: 0, rank: 1, ranked_members: 0 }) as { approved: number; pending: number; rank: number; ranked_members: number }
}

export async function myNotifications(userId: string, limit = 100) {
  const supabase = await createClient()
  const { data } = await supabase.from('notifications').select('*').eq('recipient_id', userId).order('created_at', { ascending: false }).limit(limit)
  return (data ?? []) as Notification[]
}

export async function myApplications(userId: string) {
  const supabase = await createClient()
  const { data } = await supabase.from('membership_applications').select('*').eq('applicant_id', userId).order('created_at', { ascending: false })
  return (data ?? []) as MembershipApplication[]
}

export async function myTeams(userId: string) {
  const supabase = await createClient()
  const { data } = await supabase.from('team_memberships').select('team_role, teams(id, name, slug, summary)').eq('member_id', userId)
  return (data ?? []) as unknown as { team_role: 'member' | 'coordinator'; teams: { id: string; name: string; slug: string; summary: string } }[]
}
