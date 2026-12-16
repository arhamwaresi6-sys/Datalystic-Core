import { canManageTasks, isStaff, type Viewer } from '@/lib/auth'

export type AppNavItem = { label: string; href: string; badge?: number }
export type AppNavSection = { label?: string; items: AppNavItem[] }

export function portalNav(v: Viewer, unread: number): AppNavSection[] {
  if (!v.isActive) {
    return [{ items: [
      { label: 'Overview', href: '/portal' },
      { label: 'Membership application', href: '/portal/application' },
      { label: 'Notifications', href: '/portal/notifications', badge: unread },
      { label: 'Profile', href: '/portal/profile' },
      { label: 'Account settings', href: '/portal/settings' },
    ] }]
  }
  return [
    { items: [
      { label: 'Overview', href: '/portal' },
      { label: 'My tasks', href: '/portal/tasks' },
      { label: 'Contributions', href: '/portal/contributions' },
      { label: 'Notifications', href: '/portal/notifications', badge: unread },
    ] },
    { label: 'You', items: [
      { label: 'Profile', href: '/portal/profile' },
      { label: 'Account settings', href: '/portal/settings' },
    ] },
  ]
}

export function adminNav(v: Viewer, counts: { applications?: number; points?: number; messages?: number } = {}): AppNavSection[] {
  const people: AppNavItem[] = []
  if (v.can('applications.review')) people.push({ label: 'Applications', href: '/admin/applications', badge: counts.applications })
  if (v.can('members.view_all')) people.push({ label: 'Members', href: '/admin/members' })
  if (v.can('teams.manage')) people.push({ label: 'Teams', href: '/admin/teams' })

  const work: AppNavItem[] = []
  if (canManageTasks(v)) work.push({ label: 'Tasks', href: '/admin/tasks' })
  if (v.can('points.review') || v.can('points.award')) work.push({ label: 'Contributions', href: '/admin/contributions', badge: counts.points })
  if (v.can('activities.manage')) work.push({ label: 'Activities', href: '/admin/activities' })

  const content: AppNavItem[] = []
  if (v.can('content.manage')) content.push({ label: 'Articles', href: '/admin/articles' })
  if (v.can('messages.view')) content.push({ label: 'Messages', href: '/admin/messages', badge: counts.messages })

  const system: AppNavItem[] = []
  if (v.can('audit.view')) system.push({ label: 'Audit log', href: '/admin/audit' })

  return [
    { items: [{ label: 'Overview', href: '/admin' }] },
    { label: 'People', items: people },
    { label: 'Work', items: work },
    { label: 'Content', items: content },
    { label: 'System', items: system },
  ].filter((s) => s.items.length)
}

export { isStaff }
