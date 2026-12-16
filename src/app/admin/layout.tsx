import type { Metadata } from 'next'
import { AppShell } from '@/components/app/shell'
import { requireStaff } from '@/lib/auth'
import { getOverview } from '@/lib/data/admin'
import { unreadCount } from '@/lib/data/portal'
import { adminNav } from '@/lib/nav'

export const metadata: Metadata = { title: { default: 'Administration', template: '%s — Administration' }, robots: { index: false } }

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const viewer = await requireStaff()
  const [overview, unread] = await Promise.all([getOverview(viewer), unreadCount(viewer.id)])
  const sections = adminNav(viewer, {
    applications: viewer.can('applications.review') ? overview?.applications_pending : undefined,
    points: viewer.can('points.review') ? overview?.points_pending : undefined,
    messages: viewer.can('messages.view') ? overview?.messages_new : undefined,
  })
  return <AppShell viewer={viewer} area="admin" sections={sections} unread={unread}>{children}</AppShell>
}
