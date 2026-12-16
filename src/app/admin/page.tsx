import Link from 'next/link'
import { ButtonLink } from '@/components/ui/button'
import { EmptyState, Notice, PageHeader, Panel, Stat, StatusBadge } from '@/components/ui/display'
import { canManageTasks, requireStaff } from '@/lib/auth'
import { getOverview, listApplications, listLedger, listTasks } from '@/lib/data/admin'
import { relative } from '@/lib/format'

export default async function AdminOverview({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const viewer = await requireStaff()
  const { denied } = await searchParams
  const [o, apps, points, tasks] = await Promise.all([
    getOverview(viewer),
    viewer.can('applications.review') ? listApplications('pending') : Promise.resolve([]),
    viewer.can('points.review') ? listLedger('pending') : Promise.resolve([]),
    canManageTasks(viewer) ? listTasks() : Promise.resolve([]),
  ])
  const inReview = tasks.filter((t) => t.task_assignments.some((a) => a.status === 'submitted'))

  return (
    <>
      <PageHeader title="Overview" description="What needs attention across the community." />
      {denied && <div className="mb-6"><Notice tone="warn">You don’t have permission to open that page.</Notice></div>}

      {o && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Stat label="Active members" value={o.members_active} href={viewer.can('members.view_all') ? '/admin/members' : undefined} />
          <Stat label="Applications waiting" value={o.applications_pending} href={viewer.can('applications.review') ? '/admin/applications' : undefined} />
          <Stat label="Points awaiting approval" value={o.points_pending} href={viewer.can('points.review') ? '/admin/contributions' : undefined} />
          <Stat label="Work awaiting review" value={o.assignments_review} href={canManageTasks(viewer) ? '/admin/tasks' : undefined} />
          <Stat label="Active teams" value={o.teams} />
          <Stat label="Open tasks" value={o.tasks_open} />
          <Stat label="Points approved, 30 days" value={o.points_approved_30d} />
          <Stat label="New messages" value={o.messages_new} href={viewer.can('messages.view') ? '/admin/messages' : undefined} />
        </div>
      )}

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        {viewer.can('applications.review') && (
          <Panel title="Oldest applications" actions={<Link href="/admin/applications" className="link text-sm">All</Link>}>
            {apps.length ? (
              <ul className="divide-y divide-line">
                {apps.slice(0, 5).map((a) => (
                  <li key={a.id} className="flex items-center justify-between gap-4 py-2.5 first:pt-0 last:pb-0">
                    <Link href={`/admin/applications/${a.id}`} className="font-medium hover:text-accent">{a.full_name}</Link>
                    <span className="text-sm text-muted">{relative(a.created_at)}</span>
                  </li>
                ))}
              </ul>
            ) : <p className="text-sm text-muted">No applications waiting.</p>}
          </Panel>
        )}
        {viewer.can('points.review') && (
          <Panel title="Points to approve" actions={<Link href="/admin/contributions" className="link text-sm">Review queue</Link>}>
            {points.length ? (
              <ul className="divide-y divide-line">
                {points.slice(0, 5).map((e) => (
                  <li key={e.id} className="flex items-center justify-between gap-4 py-2.5 first:pt-0 last:pb-0 text-sm">
                    <span><span className="font-medium">{e.member}</span> <span className="text-muted">— {e.reason}</span></span>
                    <span className="tabular font-medium">+{e.points}</span>
                  </li>
                ))}
              </ul>
            ) : <p className="text-sm text-muted">Nothing waiting.</p>}
          </Panel>
        )}
        {canManageTasks(viewer) && (
          <Panel title="Submitted work" description={viewer.can('tasks.manage') ? undefined : 'Tasks in the teams you coordinate.'} actions={<ButtonLink href="/admin/tasks" variant="secondary" size="sm">Manage tasks</ButtonLink>}>
            {inReview.length ? (
              <ul className="divide-y divide-line">
                {inReview.slice(0, 6).map((t) => (
                  <li key={t.id} className="flex items-center justify-between gap-4 py-2.5 first:pt-0 last:pb-0">
                    <Link href={`/admin/tasks/${t.id}`} className="font-medium hover:text-accent">{t.title}</Link>
                    <StatusBadge value="submitted" />
                  </li>
                ))}
              </ul>
            ) : <EmptyState title="No submissions waiting for review" />}
          </Panel>
        )}
      </div>
    </>
  )
}
