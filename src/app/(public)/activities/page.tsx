import type { Metadata } from 'next'
import Link from 'next/link'
import { ActivityList, PageIntro } from '@/components/site/lists'
import { EmptyState } from '@/components/ui/display'
import { cn } from '@/components/ui/cn'
import { listActivities } from '@/lib/data/public'

export const metadata: Metadata = { title: 'Activities' }

const FILTERS = [
  { value: '', label: 'All' },
  { value: 'active', label: 'Happening now' },
  { value: 'planned', label: 'Upcoming' },
  { value: 'completed', label: 'Completed' },
  { value: 'archived', label: 'Archive' },
]

export default async function ActivitiesPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status = '' } = await searchParams
  const valid = FILTERS.some((f) => f.value === status) ? status : ''
  const activities = await listActivities({ status: valid || undefined })
  return (
    <div className="container">
      <PageIntro title="Activities">Workshops, projects, seminars, study groups and hackathons run by our teams.</PageIntro>
      <nav aria-label="Filter activities" className="my-8 flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <Link
            key={f.value}
            href={f.value ? `/activities?status=${f.value}` : '/activities'}
            aria-current={valid === f.value ? 'page' : undefined}
            className={cn('rounded-full border px-4 py-1.5 text-sm', valid === f.value ? 'border-ink bg-ink text-paper' : 'border-line hover:border-ink/40')}
          >
            {f.label}
          </Link>
        ))}
      </nav>
      {activities.length ? (
        <ActivityList activities={activities} />
      ) : (
        <EmptyState title={valid ? 'Nothing in this category yet' : 'No activities published yet'}>
          {valid ? <Link href="/activities" className="link">Show all activities</Link> : 'Activities appear here as soon as a team publishes one.'}
        </EmptyState>
      )}
    </div>
  )
}
