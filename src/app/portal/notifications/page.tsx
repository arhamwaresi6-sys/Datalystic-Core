import type { Metadata } from 'next'
import Link from 'next/link'
import { ActionForm, Hidden } from '@/components/ui/form'
import { EmptyState, PageHeader } from '@/components/ui/display'
import { markNotificationsRead } from '@/lib/actions/profile'
import { requireViewer } from '@/lib/auth'
import { myNotifications } from '@/lib/data/portal'
import { relative } from '@/lib/format'

export const metadata: Metadata = { title: 'Notifications' }

export default async function NotificationsPage() {
  const viewer = await requireViewer()
  const notes = await myNotifications(viewer.id)
  const unread = notes.filter((n) => !n.read_at).length
  return (
    <>
      <PageHeader
        title="Notifications"
        description={unread ? `${unread} unread` : 'You’re all caught up.'}
        actions={unread > 0 && <ActionForm action={markNotificationsRead} submitLabel="Mark all as read" pendingLabel="Updating…" variant="secondary" inline />}
      />
      {notes.length ? (
        <ul className="divide-y divide-line rounded-panel border border-line bg-surface">
          {notes.map((n) => (
            <li key={n.id} className="flex items-start gap-4 px-5 py-4">
              <span className={`mt-2 size-2 shrink-0 rounded-full ${n.read_at ? 'bg-transparent' : 'bg-accent'}`} aria-label={n.read_at ? undefined : 'Unread'} />
              <div className="min-w-0 flex-1">
                {n.link ? <Link href={n.link} className="font-medium hover:text-accent">{n.title}</Link> : <p className="font-medium">{n.title}</p>}
                {n.body && <p className="text-sm text-muted">{n.body}</p>}
                <p className="mt-1 text-xs text-muted">{relative(n.created_at)}</p>
              </div>
              {!n.read_at && (
                <ActionForm action={markNotificationsRead} submitLabel="Mark read" pendingLabel="…" variant="ghost" inline>
                  <Hidden name="id" value={n.id} />
                </ActionForm>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState title="No notifications yet">Task assignments, reviews and approvals will show up here.</EmptyState>
      )}
    </>
  )
}
