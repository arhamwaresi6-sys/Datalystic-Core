import type { Metadata } from 'next'
import Link from 'next/link'
import { ActionForm, Hidden } from '@/components/ui/form'
import { EmptyState, PageHeader } from '@/components/ui/display'
import { cn } from '@/components/ui/cn'
import { setMessageStatus } from '@/lib/actions/admin'
import { requirePermission } from '@/lib/auth'
import { listMessages } from '@/lib/data/admin'
import { formatDateTime } from '@/lib/format'

export const metadata: Metadata = { title: 'Messages' }
const TABS = ['new', 'read', 'archived']

export default async function MessagesAdmin({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requirePermission('messages.view')
  const { status = 'new' } = await searchParams
  const current = TABS.includes(status) ? status : 'new'
  const messages = await listMessages(current)
  return (
    <>
      <PageHeader title="Messages" description="Sent through the public contact form. Reply from your own email client." />
      <nav aria-label="Status" className="mb-6 flex gap-1 border-b border-line">
        {TABS.map((t) => (
          <Link key={t} href={`/admin/messages?status=${t}`} aria-current={t === current ? 'page' : undefined}
            className={cn('-mb-px border-b-2 px-4 py-2.5 text-sm capitalize', t === current ? 'border-accent font-medium' : 'border-transparent text-muted hover:text-ink')}>{t}</Link>
        ))}
      </nav>
      {messages.length ? (
        <ul className="space-y-4">
          {messages.map((m) => (
            <li key={m.id} className="rounded-panel border border-line bg-surface p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-semibold">{m.subject}</p>
                  <p className="text-sm text-muted">{m.name} · <a href={`mailto:${m.email}?subject=${encodeURIComponent('Re: ' + m.subject)}`} className="link">{m.email}</a> · {formatDateTime(m.created_at)}</p>
                </div>
                <div className="flex gap-2">
                  {TABS.filter((t) => t !== current).map((t) => (
                    <ActionForm key={t} action={setMessageStatus} submitLabel={t === 'new' ? 'Mark new' : t === 'read' ? 'Mark read' : 'Archive'} pendingLabel="…" variant="ghost" inline>
                      <Hidden name="id" value={m.id} /><Hidden name="status" value={t} />
                    </ActionForm>
                  ))}
                </div>
              </div>
              <p className="mt-3 whitespace-pre-line">{m.message}</p>
            </li>
          ))}
        </ul>
      ) : <EmptyState title={`No ${current} messages`} />}
    </>
  )
}
