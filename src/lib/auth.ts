import 'server-only'
import { cache } from 'react'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import type { Permission, Profile, RoleKey } from '@/types/db'

export interface Viewer {
  id: string
  email: string
  profile: Profile
  roles: RoleKey[]
  permissions: Set<Permission>
  isActive: boolean
  coordinatesTeams: string[]
  can: (p: Permission) => boolean
}

/**
 * The signed-in user with roles and permissions, loaded once per request.
 * This is for rendering decisions only — the database re-checks every read
 * and write with RLS and permission-checked functions.
 */
export const getViewer = cache(async (): Promise<Viewer | null> => {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const [{ data: profile }, { data: roleRows }, { data: teamRows }] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', user.id).single<Profile>(),
    supabase.from('member_roles').select('role_key').eq('member_id', user.id),
    supabase.from('team_memberships').select('team_id').eq('member_id', user.id).eq('team_role', 'coordinator'),
  ])
  if (!profile) return null

  const isActive = profile.status === 'active'
  const roles = isActive ? ((roleRows ?? []).map((r) => r.role_key) as RoleKey[]) : []
  let permissions = new Set<Permission>()
  if (roles.length) {
    const { data: permRows } = await supabase.from('role_permissions').select('permission_key').in('role_key', roles)
    permissions = new Set((permRows ?? []).map((r) => r.permission_key as Permission))
  }

  return {
    id: user.id,
    email: user.email ?? profile.email,
    profile,
    roles,
    permissions,
    isActive,
    coordinatesTeams: isActive ? (teamRows ?? []).map((t) => t.team_id as string) : [],
    can: (p) => permissions.has(p),
  }
})

export async function requireViewer(next = '/portal'): Promise<Viewer> {
  const viewer = await getViewer()
  if (!viewer) redirect(`/login?next=${encodeURIComponent(next)}`)
  return viewer
}

export async function requireActiveMember(): Promise<Viewer> {
  const viewer = await requireViewer()
  if (!viewer.isActive) redirect('/portal')
  return viewer
}

/** Staff area: any management permission, or coordinating at least one team. */
export const STAFF_PERMISSIONS: Permission[] = [
  'members.view_all', 'applications.review', 'teams.manage', 'tasks.manage', 'points.review',
  'activities.manage', 'content.manage', 'messages.view', 'audit.view', 'analytics.view',
]

export function isStaff(v: Viewer) {
  return v.isActive && (STAFF_PERMISSIONS.some((p) => v.can(p)) || v.coordinatesTeams.length > 0)
}

export async function requireStaff(): Promise<Viewer> {
  const viewer = await requireViewer('/admin')
  if (!isStaff(viewer)) redirect('/portal?denied=admin')
  return viewer
}

export async function requirePermission(...anyOf: Permission[]): Promise<Viewer> {
  const viewer = await requireStaff()
  if (!anyOf.some((p) => viewer.can(p))) redirect('/admin?denied=1')
  return viewer
}

export function canManageTasks(v: Viewer) {
  return v.can('tasks.manage') || v.coordinatesTeams.length > 0
}
