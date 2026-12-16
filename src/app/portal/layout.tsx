import type { Metadata } from 'next'
import { AppShell } from '@/components/app/shell'
import { requireViewer } from '@/lib/auth'
import { unreadCount } from '@/lib/data/portal'
import { portalNav } from '@/lib/nav'

export const metadata: Metadata = { title: { default: 'Member portal', template: '%s — Member portal' }, robots: { index: false } }

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const viewer = await requireViewer()
  const unread = await unreadCount(viewer.id)
  return (
    <AppShell viewer={viewer} area="portal" sections={portalNav(viewer, unread)} unread={unread}>
      {children}
    </AppShell>
  )
}
