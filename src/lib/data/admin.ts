import 'server-only'
import { createClient } from '@/lib/supabase/server'
import type { Viewer } from '@/lib/auth'
import type { AuditLog, ContactMessage, LedgerEntry, MembershipApplication, Profile, Task, TaskAssignment, Team } from '@/types/db'

export type Overview = {
  members_active: number; members_pending: number; applications_pending: number; teams: number
  tasks_open: number; assignments_review: number; points_pending: number; points_approved_30d: number; messages_new: number
}

export async function getOverview(v: Viewer): Promise<Overview | null> {
  if (!(v.can('analytics.view') || v.can('members.view_all'))) return null
  const supabase = await createClient()
  const { data } = await supabase.rpc('admin_overview')
  return data as Overview
}

/** id → display name for any members the viewer may see */
export async function nameMap(ids: (string | null | undefined)[]) {
  const unique = [...new Set(ids.filter(Boolean))] as string[]
  if (!unique.length) return new Map<string, string>()
  const supabase = await createClient()
  const { data } = await supabase.from('member_directory').select('id, full_name').in('id', unique)
  return new Map<string, string>(
    ((data ?? []) as { id: string; full_name: string }[]).map((m): [string, string] => [m.id, m.full_name || 'Member']),
  )
}

export async function activeMembers() {
  const supabase = await createClient()
  const { data } = await supabase.from('member_directory').select('id, full_name, handle').order('full_name')
  return (data ?? []) as { id: string; full_name: string; handle: string | null }[]
}

export async function listApplications(status: string) {
  const supabase = await createClient()
  let q = supabase.from('membership_applications').select('*').order('created_at', { ascending: status === 'pending' })
  if (status !== 'all') q = q.eq('status', status)
  const { data } = await q.limit(200)
  return (data ?? []) as MembershipApplication[]
}

export async function getApplication(id: string) {
  const supabase = await createClient()
  const { data } = await supabase.from('membership_applications').select('*, profiles!membership_applications_applicant_id_fkey(email, created_at)').eq('id', id).maybeSingle()
  return data as (MembershipApplication & { reviewed_by: string | null; profiles: { email: string; created_at: string } | null }) | null
}

export async function listProfiles(opts: { q?: string; status?: string }) {
  const supabase = await createClient()
  let q = supabase.from('profiles').select('*, member_roles!member_roles_member_id_fkey(role_key)').order('created_at', { ascending: false }).limit(300)
  if (opts.status) q = q.eq('status', opts.status)
  if (opts.q) {
    const term = opts.q.replace(/[%,()]/g, '')
    q = q.or(`full_name.ilike.%${term}%,email.ilike.%${term}%,handle.ilike.%${term}%`)
  }
  const { data } = await q
  return (data ?? []) as (Profile & { member_roles: { role_key: string }[] })[]
}

export async function getProfileDetail(id: string) {
  const supabase = await createClient()
  const [{ data: profile }, { data: roles }, { data: teams }, { data: ledger }] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', id).maybeSingle<Profile>(),
    supabase.from('member_roles').select('role_key, granted_at').eq('member_id', id),
    supabase.from('team_memberships').select('team_role, teams(id, name)').eq('member_id', id),
    supabase.from('point_ledger').select('points, status').eq('member_id', id),
  ])
  if (!profile) return null
  const approved = (ledger ?? []).filter((e) => e.status === 'approved').reduce((s, e) => s + (e.points as number), 0)
  return {
    profile,
    roles: (roles ?? []).map((r) => r.role_key as string),
    teams: (teams ?? []) as unknown as { team_role: string; teams: { id: string; name: string } }[],
    approved,
  }
}

export async function listAllTeams() {
  const supabase = await createClient()
  const { data } = await supabase.from('team_directory').select('*').order('name')
  return (data ?? []) as Team[]
}

export async function getTeamAdmin(id: string) {
  const supabase = await createClient()
  const [{ data: team }, { data: members }] = await Promise.all([
    supabase.from('teams').select('*').eq('id', id).maybeSingle<Team>(),
    supabase.from('team_memberships').select('member_id, team_role, joined_at').eq('team_id', id).order('team_role'),
  ])
  if (!team) return null
  const names = await nameMap((members ?? []).map((m) => m.member_id as string))
  return {
    team,
    members: (members ?? []).map((m) => ({ ...m, name: names.get(m.member_id as string) ?? 'Member' })) as { member_id: string; team_role: 'member' | 'coordinator'; joined_at: string; name: string }[],
  }
}

export async function managedTeams(v: Viewer) {
  const supabase = await createClient()
  let q = supabase.from('teams').select('id, name').eq('is_active', true).order('name')
  if (!v.can('tasks.manage')) q = q.in('id', v.coordinatesTeams.length ? v.coordinatesTeams : ['00000000-0000-0000-0000-000000000000'])
  const { data } = await q
  return (data ?? []) as { id: string; name: string }[]
}

export type TaskRow = Task & { teams: { name: string } | null; task_assignments: { status: string }[] }

export async function listTasks(status?: string) {
  const supabase = await createClient()
  let q = supabase.from('tasks').select('*, teams(name), task_assignments(status)').order('created_at', { ascending: false }).limit(300)
  if (status) q = q.eq('status', status)
  const { data } = await q
  return (data ?? []) as TaskRow[]
}

export async function getTaskAdmin(id: string) {
  const supabase = await createClient()
  const [{ data: task }, { data: assignments }] = await Promise.all([
    supabase.from('tasks').select('*, teams(name)').eq('id', id).maybeSingle(),
    supabase.from('task_assignments').select('*').eq('task_id', id).order('assigned_at'),
  ])
  if (!task) return null
  const t = task as Task & { teams: { name: string } | null }
  // eligible: team members for team tasks, otherwise every active member
  let eligible: { id: string; full_name: string }[]
  if (t.team_id) {
    const { data: tm } = await supabase.from('team_memberships').select('member_id').eq('team_id', t.team_id)
    const names = await nameMap((tm ?? []).map((m) => m.member_id as string))
    eligible = [...names].map(([id, full_name]) => ({ id, full_name }))
  } else {
    eligible = await activeMembers()
  }
  const rows = (assignments ?? []) as TaskAssignment[]
  const names = await nameMap(rows.map((a) => a.member_id))
  return { task: t, assignments: rows.map((a) => ({ ...a, name: names.get(a.member_id) ?? 'Member' })), eligible }
}

export async function listLedger(status: 'pending' | 'decided') {
  const supabase = await createClient()
  let q = supabase.from('point_ledger').select('*').limit(200)
  q = status === 'pending' ? q.eq('status', 'pending').order('created_at') : q.neq('status', 'pending').order('reviewed_at', { ascending: false })
  const { data } = await q
  const rows = (data ?? []) as LedgerEntry[]
  const names = await nameMap(rows.flatMap((e) => [e.member_id, e.requested_by, e.reviewed_by]))
  return rows.map((e) => ({ ...e, member: names.get(e.member_id) ?? 'Member', requester: e.requested_by ? names.get(e.requested_by) : undefined, reviewer: e.reviewed_by ? names.get(e.reviewed_by) : undefined }))
}

export async function listMessages(status: string) {
  const supabase = await createClient()
  const { data } = await supabase.from('contact_messages').select('*').eq('status', status).order('created_at', { ascending: false }).limit(200)
  return (data ?? []) as ContactMessage[]
}

export async function listAudit(opts: { entity?: string; page: number }) {
  const supabase = await createClient()
  const size = 50
  let q = supabase.from('audit_logs').select('*', { count: 'exact' }).order('created_at', { ascending: false }).range(opts.page * size, opts.page * size + size - 1)
  if (opts.entity) q = q.eq('entity_type', opts.entity)
  const { data, count } = await q
  const rows = (data ?? []) as AuditLog[]
  const names = await nameMap(rows.map((r) => r.actor_id))
  return { rows: rows.map((r) => ({ ...r, actor: r.actor_id ? names.get(r.actor_id) ?? r.actor_id.slice(0, 8) : 'System' })), total: count ?? 0, size }
}
