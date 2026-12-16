import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { ActionForm, Field } from '@/components/ui/form'
import { EmptyState, PageHeader, Panel, StatusBadge, Table, Td, Th } from '@/components/ui/display'
import { cn } from '@/components/ui/cn'
import { createTask } from '@/lib/actions/tasks'
import { canManageTasks, requireStaff } from '@/lib/auth'
import { listTasks, managedTeams } from '@/lib/data/admin'
import { formatDate } from '@/lib/format'

export const metadata: Metadata = { title: 'Tasks' }
const TABS = [{ v: '', l: 'All' }, { v: 'open', l: 'Open' }, { v: 'in_progress', l: 'In progress' }, { v: 'completed', l: 'Completed' }, { v: 'cancelled', l: 'Cancelled' }]

export default async function TasksAdmin({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const viewer = await requireStaff()
  if (!canManageTasks(viewer)) redirect('/admin?denied=1')
  const { status = '' } = await searchParams
  const current = TABS.some((t) => t.v === status) ? status : ''
  const [tasks, teams] = await Promise.all([listTasks(current || undefined), managedTeams(viewer)])
  const global = viewer.can('tasks.manage')

  return (
    <>
      <PageHeader title="Tasks" description={global ? 'Create, assign and review work across all teams.' : 'Tasks for the teams you coordinate.'} />
      <div className="grid gap-8 xl:grid-cols-[1fr_22rem]">
        <div>
          <nav aria-label="Status" className="mb-5 flex flex-wrap gap-1 border-b border-line">
            {TABS.map((t) => (
              <Link key={t.v} href={t.v ? `/admin/tasks?status=${t.v}` : '/admin/tasks'} aria-current={t.v === current ? 'page' : undefined}
                className={cn('-mb-px border-b-2 px-4 py-2.5 text-sm', t.v === current ? 'border-accent font-medium' : 'border-transparent text-muted hover:text-ink')}>{t.l}</Link>
            ))}
          </nav>
          {tasks.length ? (
            <Table>
              <thead><tr><Th>Task</Th><Th>Team</Th><Th>Due</Th><Th>Assignees</Th><Th>Status</Th></tr></thead>
              <tbody>
                {tasks.map((t) => {
                  const waiting = t.task_assignments.filter((a) => a.status === 'submitted').length
                  return (
                    <tr key={t.id} className="hover:bg-sunken/40">
                      <Td><Link href={`/admin/tasks/${t.id}`} className="font-medium hover:text-accent">{t.title}</Link><span className="block text-xs capitalize text-muted">{t.priority} · {t.points} pts</span></Td>
                      <Td className="text-muted">{t.teams?.name ?? 'Community'}</Td>
                      <Td className="tabular">{formatDate(t.due_at)}</Td>
                      <Td className="tabular">{t.task_assignments.length}{waiting > 0 && <span className="ml-2 text-warn">{waiting} to review</span>}</Td>
                      <Td><StatusBadge value={t.status} /></Td>
                    </tr>
                  )
                })}
              </tbody>
            </Table>
          ) : <EmptyState title="No tasks here yet">Create a task, then assign it to members.</EmptyState>}
        </div>
        <Panel title="New task">
          {teams.length || global ? (
            <ActionForm action={createTask} submitLabel="Create task" pendingLabel="Creating…">
              <Field name="title" label="Title" required />
              <Field name="team_id" label="Team" as="select" defaultValue={global ? '' : teams[0]?.id}
                options={[...(global ? [{ value: '', label: 'Community-wide (no team)' }] : []), ...teams.map((t) => ({ value: t.id, label: t.name }))]} />
              <div className="grid grid-cols-2 gap-4">
                <Field name="priority" label="Priority" as="select" defaultValue="medium" options={['low', 'medium', 'high', 'critical'].map((p) => ({ value: p, label: p[0]!.toUpperCase() + p.slice(1) }))} />
                <Field name="points" label="Points" type="number" min={0} max={1000} defaultValue={10} />
              </div>
              <Field name="due_at" label="Due" type="datetime-local" />
              <Field name="description" label="Brief" as="textarea" rows={6} hint="Markdown supported. Say what “done” looks like." />
            </ActionForm>
          ) : <p className="text-sm text-muted">You don’t coordinate an active team.</p>}
        </Panel>
      </div>
    </>
  )
}
