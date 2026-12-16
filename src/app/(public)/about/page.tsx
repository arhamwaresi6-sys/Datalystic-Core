import type { Metadata } from 'next'
import Link from 'next/link'
import { PageIntro } from '@/components/site/lists'
import { site } from '@/content/site'
import { getPublicStats } from '@/lib/data/public'

export const metadata: Metadata = { title: 'About' }

export default async function AboutPage() {
  const stats = await getPublicStats()
  return (
    <div className="container">
      <PageIntro title="A community built around doing the work well">{site.description}</PageIntro>

      <div className="grid gap-16 py-16 md:grid-cols-[1fr_20rem]">
        <div className="space-y-14">
          <section>
            <h2 className="text-h2 font-semibold">How we work</h2>
            <div className="reading mt-5 max-w-prose">
              <p>Members join a team around a domain — machine learning, statistics, data engineering, visualisation — and take on tasks that move a project forward. Coordinators break projects into tasks, assign them and review what comes back.</p>
              <p>Every contribution is recorded in a ledger. Points are only counted once someone other than the contributor has approved them, and every decision is logged so it can be audited later.</p>
              <p>Activities — workshops, seminars, study groups and hackathons — are open to members and often to the public. Write-ups and teaching material are published as articles so anyone can learn from them.</p>
            </div>
          </section>

          <section>
            <h2 className="text-h2 font-semibold">What we value</h2>
            <dl className="mt-6 grid gap-8 sm:grid-cols-2">
              {site.values.map((v) => (
                <div key={v.title}>
                  <dt className="font-semibold">{v.title}</dt>
                  <dd className="mt-1 text-muted">{v.body}</dd>
                </div>
              ))}
            </dl>
          </section>
        </div>

        <aside className="h-fit space-y-6 rounded-panel border border-line bg-surface p-6">
          <div>
            <p className="tabular text-4xl font-semibold">{stats.members}</p>
            <p className="text-sm text-muted">active members</p>
          </div>
          <div>
            <p className="tabular text-4xl font-semibold">{stats.teams}</p>
            <p className="text-sm text-muted">teams</p>
          </div>
          <div className="space-y-2 border-t border-line pt-5 text-sm">
            <Link href="/mission" className="link block">Mission & vision</Link>
            <Link href="/council" className="link block">Executive Council</Link>
            <Link href="/governance" className="link block">Governance documents</Link>
          </div>
        </aside>
      </div>
    </div>
  )
}
