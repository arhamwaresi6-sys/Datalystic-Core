import type { Metadata } from 'next'
import Link from 'next/link'
import { ArticleList, PageIntro, SectionHeading } from '@/components/site/lists'
import { EmptyState } from '@/components/ui/display'
import { listActivities, listArticles } from '@/lib/data/public'

export const metadata: Metadata = { title: 'Research & Learning' }

export default async function ResearchPage() {
  const [research, tutorials, resources, studyGroups] = await Promise.all([
    listArticles({ category: 'research', limit: 6 }),
    listArticles({ category: 'tutorial', limit: 6 }),
    listArticles({ category: 'resource', limit: 6 }),
    listActivities({ limit: 20 }),
  ])
  const learning = studyGroups.filter((a) => a.kind === 'study_group' || a.kind === 'workshop' || a.kind === 'seminar').slice(0, 6)

  return (
    <div className="container">
      <PageIntro title="Research & Learning">
        Research notes from team projects, tutorials written by members, and the workshops and study groups where we learn together.
      </PageIntro>

      <section className="py-16">
        <SectionHeading title="Research" intro="Write-ups of methods and findings from team projects." href="/articles?category=research" linkLabel="All research" />
        {research.length ? <ArticleList articles={research} /> : <EmptyState title="No research published yet">Findings are published here after peer review.</EmptyState>}
      </section>

      <section className="border-t border-line py-16">
        <SectionHeading title="Tutorials" intro="Step-by-step guides written by members." href="/articles?category=tutorial" linkLabel="All tutorials" />
        {tutorials.length ? <ArticleList articles={tutorials} /> : <EmptyState title="No tutorials yet" />}
      </section>

      <section className="border-t border-line py-16">
        <SectionHeading title="Learning sessions" intro="Workshops, seminars and study groups." href="/activities" linkLabel="All activities" />
        {learning.length ? (
          <ul className="grid gap-6 md:grid-cols-3">
            {learning.map((a) => (
              <li key={a.id}>
                <Link href={`/activities/${a.slug}`} className="block h-full rounded-panel border border-line bg-surface p-5 hover:border-accent/50">
                  <span className="text-sm text-muted">{a.kind.replace('_', ' ')}</span>
                  <span className="mt-1 block font-semibold">{a.title}</span>
                  {a.summary && <span className="mt-2 block text-sm text-muted">{a.summary}</span>}
                </Link>
              </li>
            ))}
          </ul>
        ) : <EmptyState title="No learning sessions scheduled yet" />}
      </section>

      {resources.length > 0 && (
        <section className="border-t border-line py-16">
          <SectionHeading title="Resources" href="/articles?category=resource" linkLabel="All resources" />
          <ArticleList articles={resources} />
        </section>
      )}
    </div>
  )
}
