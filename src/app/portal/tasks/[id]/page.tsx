import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ActionForm, Field, Hidden } from '@/components/ui/form'
import { Badge, Notice, Panel, StatusBadge } from '@/components/ui/display'
import { Markdown } from '@/components/ui/markdown'
import { updateMyAssignment } from '@/lib/actions/tasks'
import { requireActiveMember } from '@/lib/auth'
import { myAssignmentForTask } from '@/lib/data/portal'
import { formatDate, formatDateTime } from '@/lib/format'

export const metadata: Metadata = { title: 'Task' }

const STEPS = ['assigned', 'in_progress', 'submitted', 'approved'] as const

export default async function TaskDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const viewer = await requireActiveMember()
  const { id } = await params
  const a = await myAssignmentForTask(viewer.id, id)
  if (!a) notFound()
  const t = a.tasks
  const stepIndex = a.status === 'changes_requested' ? 1 : STEPS.indexOf(a.status as (typeof STEPS)[number])

  return (
    <>
      <Link href="/portal/tasks" className="text-sm text-muted hover:text-ink">← My tasks</Link>
      <div className="mt-4 flex flex-wrap items-start justify-between gap-4 border-b border-line pb-6">
        <div>
          <h1 className="text-h2 font-semibold">{t.title}</h1>
          <p className="mt-1 text-muted">{t.teams?.name ?? 'Community task'}</p>
        </div>
        <StatusBadge value={a.status} />
      </div>

      <ol className="my-8 grid grid-cols-4 gap-2" aria-label="Progress">
        {STEPS.map((s, i) => (
          <li key={s} className="space-y-2">
            <div className={`h-1 rounded-full ${i <= stepIndex ? 'bg-accent' : 'bg-line'}`} />
            <p className={`text-xs capitalize ${i <= stepIndex ? 'text-ink' : 'text-muted'}`}>{s.replace('_', ' ')}</p>
          </li>
        ))}
      </ol>

      <div className="grid gap-8 lg:grid-cols-[1fr_20rem]">
        <div className="space-y-6">
          {a.status === 'changes_requested' && a.review_note && <Notice tone="warn"><strong className="font-medium">Changes requested:</strong> {a.review_note}</Notice>}
          {a.status === 'approved' && <Notice tone="signal">Approved {formatDate(a.reviewed_at)}{t.points > 0 && ` — ${t.points} points added to your ledger`}.{a.review_note && ` “${a.review_note}”`}</Notice>}
          <Panel title="Brief">
            {t.description ? <Markdown>{t.description}</Markdown> : <p className="text-muted">No description was added. Ask your coordinator if anything is unclear.</p>}
          </Panel>

          {(a.status === 'assigned' || a.status === 'changes_requested') && (
            <Panel title="Start working" description="Let your coordinator know you’ve picked this up.">
              <ActionForm action={updateMyAssignment} submitLabel="Mark as in progress" pendingLabel="Updating…" variant="secondary">
                <Hidden name="assignment_id" value={a.id} />
                <Hidden name="status" value="in_progress" />
              </ActionForm>
            </Panel>
          )}
          {(a.status === 'in_progress' || a.status === 'changes_requested' || a.status === 'assigned') && (
            <Panel title="Submit for review" description="Link to your work (notebook, repository, document) and summarise what you did.">
              <ActionForm action={updateMyAssignment} submitLabel="Submit for review" pendingLabel="Submitting…" confirm="Submit this task for review?">
                <Hidden name="assignment_id" value={a.id} />
                <Hidden name="status" value="submitted" />
                <Field name="note" label="Summary and links" as="textarea" rows={5} defaultValue={a.member_note} required />
              </ActionForm>
            </Panel>
          )}
          {a.status === 'submitted' && (
            <Panel title="Submitted">
              <p className="text-sm text-muted">Submitted {formatDateTime(a.submitted_at)}. Your coordinator will review it.</p>
              {a.member_note && <p className="mt-3 whitespace-pre-line text-sm">{a.member_note}</p>}
            </Panel>
          )}
        </div>

        <aside className="h-fit rounded-panel border border-line bg-surface p-5">
          <dl className="space-y-4 text-sm">
            <div><dt className="text-muted">Due</dt><dd className="font-medium">{formatDateTime(t.due_at)}</dd></div>
            <div><dt className="text-muted">Priority</dt><dd><Badge tone={t.priority === 'critical' ? 'danger' : t.priority === 'high' ? 'warn' : 'neutral'}>{t.priority}</Badge></dd></div>
            <div><dt className="text-muted">Points on approval</dt><dd className="tabular font-medium">{t.points}</dd></div>
            <div><dt className="text-muted">Assigned</dt><dd>{formatDate(a.assigned_at)}</dd></div>
            {a.started_at && <div><dt className="text-muted">Started</dt><dd>{formatDate(a.started_at)}</dd></div>}
          </dl>
        </aside>
      </div>
    </>
  )
}
