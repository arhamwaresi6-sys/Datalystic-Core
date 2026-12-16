import type { Metadata } from 'next'
import Link from 'next/link'
import { EmptyState, PageHeader, StatusBadge, Table, Td, Th } from '@/components/ui/display'
import { cn } from '@/components/ui/cn'
import { requireActiveMember } from '@/lib/auth'
import { myAssignments } from '@/lib/data/portal'
import { formatDate } from '@/lib/format'

export const metadata: Metadata = { title: 'My tasks' }

const VIEWS = [
  { key: 'open', label: 'Open', match: (s: string) => ['assigned', 'in_progress', 'changes_requested'].includes(s) },
  { key: 'review', label: 'In review', match: (s: string) => s === 'submitted' },
  { key: 'done', label: 'Approved', match: (s: string) => s === 'approved' },
]

export default async function TasksPage({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const viewer = await requireActiveMember()
  const { view = 'open' } = await searchParams
  const current = VIEWS.find((v) => v.key === view) ?? VIEWS[0]!
  const all = await myAssignments(viewer.id)
  const rows = all.filter((a) => current.match(a.status))
  const now = Date.now()

  return (
    <>
      <PageHeader title="My tasks" description="Work assigned to you by your coordinators. Approved tasks add points to your ledger." />
      <nav aria-label="Task status" className="mb-6 flex gap-1 border-b border-line">
        {VIEWS.map((v) => {
          const n = all.filter((a) => v.match(a.status)).length
          return (
            <Link key={v.key} href={`/portal/tasks?view=${v.key}`} aria-current={v.key === current.key ? 'page' : undefined}
              className={cn('-mb-px border-b-2 px-4 py-2.5 text-sm', v.key === current.key ? 'border-accent font-medium text-ink' : 'border-transparent text-muted hover:text-ink')}>
              {v.label} <span className="tabular text-muted">{n}</span>
            </Link>
          )
        })}
      </nav>
      {rows.length ? (
        <Table>
          <thead><tr><Th>Task</Th><Th>Team</Th><Th>Due</Th><Th>Points</Th><Th>Status</Th></tr></thead>
          <tbody>
            {rows.map((a) => {
              const overdue = a.tasks.due_at && new Date(a.tasks.due_at).getTime() < now && a.status !== 'approved' && a.status !== 'submitted'
              return (
                <tr key={a.id} className="hover:bg-sunken/40">
                  <Td><Link href={`/portal/tasks/${a.task_id}`} className="font-medium hover:text-accent">{a.tasks.title}</Link><span className="block text-xs capitalize text-muted">{a.tasks.priority} priority</span></Td>
                  <Td className="text-muted">{a.tasks.teams?.name ?? '—'}</Td>
                  <Td className={cn('tabular', overdue && 'font-medium text-danger')}>{formatDate(a.tasks.due_at)}{overdue && ' · overdue'}</Td>
                  <Td className="tabular">{a.tasks.points}</Td>
                  <Td><StatusBadge value={a.status} /></Td>
                </tr>
              )
            })}
          </tbody>
        </Table>
      ) : (
        <EmptyState title={current.key === 'open' ? 'Nothing to do right now' : `No ${current.label.toLowerCase()} tasks`}>
          {current.key === 'open' ? 'New assignments appear here and in your notifications.' : null}
        </EmptyState>
      )}
    </>
  )
}
