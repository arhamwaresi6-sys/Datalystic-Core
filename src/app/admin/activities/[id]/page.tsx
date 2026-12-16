import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ActivityForm } from '@/components/app/content-forms'
import { ActionForm, Field, Hidden } from '@/components/ui/form'
import { Notice, PageHeader, Panel, StatusBadge } from '@/components/ui/display'
import { addMilestone, deleteActivity, toggleMilestone } from '@/lib/actions/content'
import { requirePermission } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { formatDate } from '@/lib/format'
import type { Activity, Milestone } from '@/types/db'

export const metadata: Metadata = { title: 'Edit activity' }

export default async function EditActivity({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ created?: string }> }) {
  await requirePermission('activities.manage')
  const { id } = await params
  const { created } = await searchParams
  const supabase = await createClient()
  const [{ data: activity }, { data: milestones }, { data: teams }] = await Promise.all([
    supabase.from('activities').select('*').eq('id', id).maybeSingle<Activity>(),
    supabase.from('milestones').select('*').eq('activity_id', id).order('position'),
    supabase.from('teams').select('id, name').eq('is_active', true).order('name'),
  ])
  if (!activity) notFound()

  return (
    <>
      <Link href="/admin/activities" className="text-sm text-muted hover:text-ink">← Activities</Link>
      <div className="mt-4">
        <PageHeader title={activity.title} actions={<><StatusBadge value={activity.status} />{activity.status !== 'draft' && <Link href={`/activities/${activity.slug}`} className="link text-sm">View public page</Link>}</>} />
      </div>
      {created && <div className="mb-6"><Notice tone="signal">Activity created.</Notice></div>}
      <div className="grid gap-8 xl:grid-cols-[1fr_22rem]">
        <ActivityForm activity={activity} teams={teams ?? []} />
        <div className="space-y-6">
          <Panel title="Milestones">
            {(milestones as Milestone[] | null)?.length ? (
              <ul className="mb-5 space-y-2">
                {(milestones as Milestone[]).map((m) => (
                  <li key={m.id} className="flex items-start justify-between gap-3 text-sm">
                    <span className={m.completed_at ? 'text-muted line-through' : ''}>{m.title}{m.due_date && <span className="block text-xs text-muted no-underline">due {formatDate(m.due_date)}</span>}</span>
                    <ActionForm action={toggleMilestone} submitLabel={m.completed_at ? 'Reopen' : 'Done'} pendingLabel="…" variant="ghost" inline>
                      <Hidden name="id" value={m.id} /><Hidden name="activity_id" value={activity.id} /><Hidden name="done" value={m.completed_at ? 'false' : 'true'} />
                    </ActionForm>
                  </li>
                ))}
              </ul>
            ) : <p className="mb-5 text-sm text-muted">No milestones yet.</p>}
            <ActionForm action={addMilestone} submitLabel="Add milestone" pendingLabel="Adding…" variant="secondary" resetOnSuccess>
              <Hidden name="activity_id" value={activity.id} />
              <Field name="title" label="Milestone" />
              <Field name="due_date" label="Due date" type="date" />
            </ActionForm>
          </Panel>
          <Panel title="Delete activity" description="Removes it and its milestones permanently. Archive it instead to keep the record.">
            <ActionForm action={deleteActivity} submitLabel="Delete activity" pendingLabel="Deleting…" variant="danger" confirm="Delete this activity permanently? This can’t be undone.">
              <Hidden name="id" value={activity.id} />
            </ActionForm>
          </Panel>
        </div>
      </div>
    </>
  )
}
