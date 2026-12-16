import Link from 'next/link'
import { ButtonLink } from '@/components/ui/button'
import { Badge, EmptyState, Notice, PageHeader, Panel, Stat, StatusBadge } from '@/components/ui/display'
import { requireViewer } from '@/lib/auth'
import { myApplications, myAssignments, myContributionSummary, myNotifications, myTeams } from '@/lib/data/portal'
import { formatDate, relative } from '@/lib/format'

export default async function PortalHome({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const viewer = await requireViewer()
  const { denied } = await searchParams
  const firstName = viewer.profile.full_name.split(' ')[0] || 'there'

  if (!viewer.isActive) {
    const [latest] = await myApplications(viewer.id)
    return (
      <>
        <PageHeader title={`Welcome, ${firstName}`} description="Your account is set up. Membership unlocks tasks, teams and contributions." />
        {viewer.profile.status === 'suspended' ? (
          <Notice tone="danger">Your membership is suspended. Contact the council through the <Link href="/contact" className="link">contact page</Link> if you think this is a mistake.</Notice>
        ) : !latest ? (
          <Panel title="Apply for membership" description="Tell the council about yourself. Most applications are reviewed within a week.">
            <ButtonLink href="/portal/application">Start your application</ButtonLink>
          </Panel>
        ) : (
          <Panel title="Your application" actions={<StatusBadge value={latest.status} />}>
            <p className="text-muted">
              {latest.status === 'pending' && `Submitted ${relative(latest.created_at)}. The council will notify you when it has been reviewed.`}
              {latest.status === 'waitlisted' && 'You are on the waitlist. We’ll be in touch when a place opens.'}
              {latest.status === 'rejected' && 'Your last application was not approved. You can read the council’s note and apply again.'}
            </p>
            <Link href="/portal/application" className="link mt-3 inline-block text-sm">View application</Link>
          </Panel>
        )}
      </>
    )
  }

  const [summary, assignments, notes, teams] = await Promise.all([
    myContributionSummary(), myAssignments(viewer.id), myNotifications(viewer.id, 5), myTeams(viewer.id),
  ])
  const open = assignments.filter((a) => a.status !== 'approved')
  const upcoming = [...open].sort((a, b) => (a.tasks.due_at ?? '9999').localeCompare(b.tasks.due_at ?? '9999')).slice(0, 5)

  return (
    <>
      <PageHeader title={`Welcome back, ${firstName}`} description="Your tasks, contributions and updates in one place." />
      {denied && <div className="mb-6"><Notice tone="warn">You don’t have access to the administration area.</Notice></div>}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Approved points" value={summary.approved} href="/portal/contributions" />
        <Stat label="Points awaiting review" value={summary.pending} href="/portal/contributions" />
        <Stat label="Open tasks" value={open.length} href="/portal/tasks" />
        <Stat label={summary.ranked_members ? `Rank of ${summary.ranked_members}` : 'Rank'} value={summary.approved > 0 ? `#${summary.rank}` : '—'} />
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Panel title="Up next" actions={<Link href="/portal/tasks" className="link text-sm">All tasks</Link>}>
          {upcoming.length ? (
            <ul className="divide-y divide-line">
              {upcoming.map((a) => (
                <li key={a.id} className="flex items-start justify-between gap-4 py-3 first:pt-0 last:pb-0">
                  <div>
                    <Link href={`/portal/tasks/${a.task_id}`} className="font-medium hover:text-accent">{a.tasks.title}</Link>
                    <p className="text-sm text-muted">{a.tasks.teams?.name ?? 'Community task'} · {a.tasks.due_at ? `due ${formatDate(a.tasks.due_at)}` : 'no deadline'}</p>
                  </div>
                  <StatusBadge value={a.status} />
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title="No open tasks">Your coordinator will assign work here. You can also claim points for contributions you’ve already made.</EmptyState>
          )}
        </Panel>

        <div className="space-y-6">
          <Panel title="Your teams">
            {teams.length ? (
              <ul className="space-y-2">
                {teams.map((t) => (
                  <li key={t.teams.id} className="flex items-center justify-between">
                    <Link href={`/teams/${t.teams.slug}`} className="font-medium hover:text-accent">{t.teams.name}</Link>
                    {t.team_role === 'coordinator' && <Badge tone="accent">Coordinator</Badge>}
                  </li>
                ))}
              </ul>
            ) : <p className="text-sm text-muted">You haven’t been added to a team yet. The council assigns teams after you join.</p>}
          </Panel>
          <Panel title="Recent updates" actions={<Link href="/portal/notifications" className="link text-sm">All</Link>}>
            {notes.length ? (
              <ul className="space-y-3">
                {notes.map((n) => (
                  <li key={n.id} className="text-sm">
                    <p className={n.read_at ? 'text-muted' : 'font-medium'}>{n.title}</p>
                    <p className="text-muted">{relative(n.created_at)}</p>
                  </li>
                ))}
              </ul>
            ) : <p className="text-sm text-muted">Nothing yet.</p>}
          </Panel>
        </div>
      </div>
    </>
  )
}
