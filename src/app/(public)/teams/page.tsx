import type { Metadata } from 'next'
import Link from 'next/link'
import { PageIntro } from '@/components/site/lists'
import { EmptyState } from '@/components/ui/display'
import { listTeams } from '@/lib/data/public'

export const metadata: Metadata = { title: 'Teams' }

export default async function TeamsPage() {
  const teams = await listTeams()
  return (
    <div className="container">
      <PageIntro title="Teams">Teams are where project work happens. Each has one or more coordinators who plan the work, assign tasks and review results.</PageIntro>
      <div className="mt-10">
        {teams.length ? (
          <ul className="divide-y divide-line border-y border-line">
            {teams.map((t) => (
              <li key={t.id}>
                <Link href={`/teams/${t.slug}`} className="group grid gap-2 py-7 md:grid-cols-[1fr_14rem_8rem] md:items-baseline md:gap-8">
                  <span>
                    <span className="block text-h3 font-semibold group-hover:text-accent">{t.name}</span>
                    {t.summary && <span className="mt-1 block max-w-measure text-muted">{t.summary}</span>}
                  </span>
                  <span className="text-sm text-muted">{t.coordinators?.length ? `Coordinated by ${t.coordinators.join(', ')}` : t.focus_area}</span>
                  <span className="tabular text-sm text-muted md:text-right">{t.member_count} {t.member_count === 1 ? 'member' : 'members'}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState title="No teams have been formed yet">The Executive Council creates teams as the community grows.</EmptyState>
        )}
      </div>
    </div>
  )
}
