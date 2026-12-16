import Link from 'next/link'
import { ClusterField } from '@/components/site/cluster-field'
import { ActivityList, ArticleList, SectionHeading } from '@/components/site/lists'
import { ButtonLink } from '@/components/ui/button'
import { site } from '@/content/site'
import { getPublicStats, listActivities, listArticles, listTeams } from '@/lib/data/public'


export default async function HomePage() {
  const [stats, activities, articles, teams] = await Promise.all([
    getPublicStats(),
    listActivities({ limit: 4 }),
    listArticles({ limit: 4 }),
    listTeams(),
  ])

  const counts = [
    stats.members > 0 && `${stats.members} active ${stats.members === 1 ? 'member' : 'members'}`,
    stats.teams > 0 && `${stats.teams} ${stats.teams === 1 ? 'team' : 'teams'}`,
    stats.activities > 0 && `${stats.activities} ${stats.activities === 1 ? 'activity' : 'activities'} run so far`,
  ].filter(Boolean)

  return (
    <>
      <section className="container grid items-center gap-10 pb-16 pt-14 md:grid-cols-[1.15fr_1fr] md:pt-20">
        <div className="animate-fade-in">
          <h1 className="text-display font-semibold">Data science, practised together and reviewed in the open.</h1>
          <p className="mt-6 max-w-[34rem] text-lg text-muted">{site.description}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink href="/join" size="lg">Join the community</ButtonLink>
            <ButtonLink href="/activities" size="lg" variant="secondary">Browse activities</ButtonLink>
          </div>
          {counts.length > 0 && <p className="tabular mt-8 text-sm text-muted">Right now: {counts.join(', ')}.</p>}
        </div>
        <div className="relative aspect-square w-full max-w-[560px] justify-self-center md:justify-self-end">
          <ClusterField />
          <p className="absolute bottom-0 right-0 text-xs text-muted">k-means, k = 4, on simulated points</p>
        </div>
      </section>

      <section className="border-y border-line bg-surface">
        <div className="container grid gap-10 py-16 md:grid-cols-3">
          {[
            { title: 'Work on real problems', body: 'Teams run projects end to end — from framing a question to publishing the method.', href: '/teams', cta: 'Meet the teams' },
            { title: 'Get reviewed by peers', body: 'Every submission is reviewed by someone else. Feedback is specific and recorded.', href: '/governance', cta: 'How review works' },
            { title: 'Build a record', body: 'Approved contributions add to a transparent ledger that you can point to.', href: '/about', cta: 'About recognition' },
          ].map((f) => (
            <div key={f.title}>
              <h2 className="text-h3 font-semibold">{f.title}</h2>
              <p className="mt-2 text-muted">{f.body}</p>
              <Link href={f.href} className="link mt-3 inline-block text-sm">{f.cta}</Link>
            </div>
          ))}
        </div>
      </section>

      <section className="container py-20">
        <SectionHeading title="Activities" intro="Workshops, projects and study groups run by our teams." href="/activities" linkLabel="All activities" />
        {activities.length ? (
          <ActivityList activities={activities} />
        ) : (
          <p className="text-muted">The first activities are being planned. <Link href="/join" className="link">Join</Link> to help shape them.</p>
        )}
      </section>

      {teams.length > 0 && (
        <section className="container pb-20">
          <SectionHeading title="Teams" href="/teams" linkLabel="All teams" />
          <ul className="flex flex-wrap gap-3">
            {teams.map((t) => (
              <li key={t.id}>
                <Link href={`/teams/${t.slug}`} className="inline-flex items-baseline gap-2 rounded-full border border-line bg-surface px-4 py-2 hover:border-accent/60">
                  <span className="font-medium">{t.name}</span>
                  <span className="tabular text-sm text-muted">{t.member_count}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="container pb-8">
        <SectionHeading title="From our members" intro="Research notes, tutorials and project write-ups." href="/articles" linkLabel="All articles" />
        {articles.length ? <ArticleList articles={articles} /> : <p className="text-muted">Member writing will appear here once the first articles are published.</p>}
      </section>
    </>
  )
}
