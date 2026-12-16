import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { ActionForm, Field, Hidden } from '@/components/ui/form'
import { EmptyState, PageHeader, Panel, StatusBadge } from '@/components/ui/display'
import { assignTask, reviewAssignment, unassignTask, updateTask } from '@/lib/actions/tasks'
import { canManageTasks, requireStaff } from '@/lib/auth'
import { getTaskAdmin, managedTeams } from '@/lib/data/admin'
import { formatDateTime, toInputDateTime } from '@/lib/format'

export const metadata: Metadata = { title: 'Task' }

export default async function TaskAdmin({ params }: { params: Promise<{ id: string }> }) {
  const viewer = await requireStaff()
  if (!canManageTasks(viewer)) redirect('/admin?denied=1')
  const data = await getTaskAdmin((await params).id)
  if (!data) notFound()
  const { task: t, assignments, eligible } = data
  const teams = await managedTeams(viewer)
  const assigned = new Set(assignments.map((a) => a.member_id))
  const available = eligible.filter((m) => !assigned.has(m.id))
  const closed = t.status === 'completed' || t.status === 'cancelled'

  return (
    <>
      <Link href="/admin/tasks" className="text-sm text-muted hover:text-ink">← Tasks</Link>
      <div className="mt-4"><PageHeader title={t.title} description={`${t.teams?.name ?? 'Community-wide'} · ${t.points} points · due ${formatDateTime(t.due_at)}`} actions={<StatusBadge value={t.status} />} /></div>

      <div className="grid gap-6 xl:grid-cols-[1fr_24rem]">
        <div className="space-y-6">
          <Panel title={`Assignees (${assignments.length})`}>
            {assignments.length ? (
              <ul className="divide-y divide-line">
                {assignments.map((a) => (
                  <li key={a.id} className="py-4 first:pt-0 last:pb-0">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <Link href={`/admin/members/${a.member_id}`} className="font-medium hover:text-accent">{a.name}</Link>
                      <div className="flex items-center gap-2">
                        <StatusBadge value={a.status} />
                        {a.status !== 'approved' && (
                          <ActionForm action={unassignTask} submitLabel="Unassign" pendingLabel="…" variant="ghost" inline confirm={`Unassign ${a.name}?`}>
                            <Hidden name="assignment_id" value={a.id} /><Hidden name="task_id" value={t.id} />
                          </ActionForm>
                        )}
                      </div>
                    </div>
                    {a.member_note && <p className="mt-2 whitespace-pre-line rounded-control bg-sunken px-3 py-2 text-sm">{a.member_note}</p>}
                    {a.status === 'submitted' && (
                      a.member_id === viewer.id ? (
                        <p className="mt-3 text-sm text-muted">This is your own work — another manager must review it.</p>
                      ) : (
                        <div className="mt-4 rounded-panel border border-line p-4">
                          <ActionForm action={reviewAssignment} submitLabel="Record review" pendingLabel="Saving…">
                            <Hidden name="assignment_id" value={a.id} />
                            <Field name="decision" label="Decision" as="select" defaultValue="approved" options={[
                              { value: 'approved', label: `Approve${t.points ? ` and award ${t.points} points` : ''}` },
                              { value: 'changes_requested', label: 'Request changes' },
                            ]} />
                            <Field name="note" label="Feedback" as="textarea" rows={3} hint="Required when requesting changes." />
                          </ActionForm>
                        </div>
                      )
                    )}
                    {a.review_note && a.status !== 'submitted' && <p className="mt-2 text-sm text-muted">Review: “{a.review_note}”</p>}
                  </li>
                ))}
              </ul>
            ) : <EmptyState title="Nobody assigned yet" />}
          </Panel>

          {!closed && (
            <Panel title="Assign members" description={t.team_id ? 'Only members of this team can be assigned.' : 'Any active member can be assigned.'}>
              {available.length ? (
                <ActionForm action={assignTask} submitLabel="Assign selected" pendingLabel="Assigning…" resetOnSuccess>
                  <Hidden name="task_id" value={t.id} />
                  <fieldset>
                    <legend className="sr-only">Members</legend>
                    <div className="grid max-h-64 gap-1 overflow-y-auto sm:grid-cols-2">
                      {available.map((m) => (
                        <label key={m.id} className="flex items-center gap-2 rounded-control px-2 py-1.5 text-sm hover:bg-sunken">
                          <input type="checkbox" name="member_ids" value={m.id} className="size-4 accent-[rgb(var(--accent))]" />
                          {m.full_name || 'Member'}
                        </label>
                      ))}
                    </div>
                  </fieldset>
                </ActionForm>
              ) : <p className="text-sm text-muted">{t.team_id ? 'Everyone in the team is already assigned.' : 'No other active members to assign.'}</p>}
            </Panel>
          )}
        </div>

        <Panel title="Edit task">
          <ActionForm action={updateTask} submitLabel="Save task">
            <Hidden name="id" value={t.id} />
            <Field name="title" label="Title" defaultValue={t.title} required />
            <Field name="team_id" label="Team" as="select" defaultValue={t.team_id ?? ''}
              options={[...(viewer.can('tasks.manage') ? [{ value: '', label: 'Community-wide (no team)' }] : []), ...teams.map((x) => ({ value: x.id, label: x.name }))]} />
            <div className="grid grid-cols-2 gap-4">
              <Field name="priority" label="Priority" as="select" defaultValue={t.priority} options={['low', 'medium', 'high', 'critical'].map((p) => ({ value: p, label: p[0]!.toUpperCase() + p.slice(1) }))} />
              <Field name="points" label="Points" type="number" min={0} max={1000} defaultValue={t.points} />
            </div>
            <Field name="status" label="Status" as="select" defaultValue={t.status} options={[{ value: 'open', label: 'Open' }, { value: 'in_progress', label: 'In progress' }, { value: 'completed', label: 'Completed' }, { value: 'cancelled', label: 'Cancelled' }]} />
            <Field name="due_at" label="Due" type="datetime-local" defaultValue={toInputDateTime(t.due_at)} />
            <Field name="description" label="Brief" as="textarea" rows={8} defaultValue={t.description} />
          </ActionForm>
        </Panel>
      </div>
    </>
  )
}
