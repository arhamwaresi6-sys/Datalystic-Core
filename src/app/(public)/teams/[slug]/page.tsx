import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { ActivityList } from '@/components/site/lists'
import { Badge, EmptyState } from '@/components/ui/display'
import { getTeam, listActivities } from '@/lib/data/public'

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const team = await getTeam((await params).slug)
  return { title: team?.name ?? 'Team' }
}

export default async function TeamPage({ params }: Props) {
  const team = await getTeam((await params).slug)
  if (!team || !team.is_active) notFound()
  const activities = await listActivities({ teamId: team.id })
  return (
    <div className="container py-16">
      <div className="max-w-measure">
        {team.focus_area && <Badge tone="accent">{team.focus_area}</Badge>}
        <h1 className="mt-4 text-h1 font-semibold">{team.name}</h1>
        {team.summary && <p className="mt-4 text-lg text-muted">{team.summary}</p>}
      </div>
      <dl className="mt-10 flex flex-wrap gap-x-12 gap-y-4 border-y border-line py-5">
        <div><dt className="text-sm text-muted">Members</dt><dd className="tabular text-xl font-semibold">{team.member_count}</dd></div>
        <div><dt className="text-sm text-muted">Coordinators</dt><dd className="text-lg">{team.coordinators?.length ? team.coordinators.join(', ') : 'Not yet assigned'}</dd></div>
      </dl>
      {team.description && <p className="reading mt-10 max-w-prose whitespace-pre-line">{team.description}</p>}
      <h2 className="mb-6 mt-16 text-h2 font-semibold">Activities</h2>
      {activities.length ? <ActivityList activities={activities} /> : <EmptyState title="No public activities from this team yet" />}
    </div>
  )
}
