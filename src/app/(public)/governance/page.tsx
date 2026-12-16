import type { Metadata } from 'next'
import Link from 'next/link'
import { PageIntro } from '@/components/site/lists'
import { EmptyState } from '@/components/ui/display'
import { listGovernance } from '@/lib/data/public'
import { formatDate, humanize } from '@/lib/format'

export const metadata: Metadata = { title: 'Governance' }

export default async function GovernancePage() {
  const docs = await listGovernance()
  const groups = docs.reduce<Record<string, typeof docs>>((acc, d) => ((acc[d.category] ??= []).push(d), acc), {})
  return (
    <div className="container">
      <PageIntro title="Governance">
        How Datalystic Core is run: our constitution, policies, code of conduct and published decisions. The <Link href="/council" className="link">Executive Council</Link> maintains these documents.
      </PageIntro>
      <div className="mt-6 grid gap-x-12 md:grid-cols-[1fr_18rem]">
        <div>
          {docs.length ? Object.entries(groups).map(([cat, list]) => (
            <section key={cat} className="border-b border-line py-10">
              <h2 className="text-h3 font-semibold">{humanize(cat)}</h2>
              <ul className="mt-4 space-y-5">
                {list.map((d) => (
                  <li key={d.id}>
                    <Link href={`/governance/${d.slug}`} className="group block">
                      <span className="font-medium group-hover:text-accent">{d.title}</span>
                      <span className="tabular ml-2 text-sm text-muted">v{d.version}{d.effective_date && `, effective ${formatDate(d.effective_date)}`}</span>
                      {d.summary && <span className="mt-1 block max-w-measure text-muted">{d.summary}</span>}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )) : <div className="py-10"><EmptyState title="No governance documents published yet">The council publishes the constitution and policies here once they are ratified.</EmptyState></div>}
        </div>
        <aside className="h-fit space-y-5 py-10 text-sm">
          <div>
            <h2 className="font-semibold">Roles</h2>
            <ul className="mt-2 space-y-1.5 text-muted">
              <li><strong className="font-medium text-ink">Members</strong> take on tasks and claim contributions.</li>
              <li><strong className="font-medium text-ink">Reviewers</strong> evaluate submitted work.</li>
              <li><strong className="font-medium text-ink">Coordinators</strong> lead teams and assign work.</li>
              <li><strong className="font-medium text-ink">Executive Council</strong> approves members and points.</li>
              <li><strong className="font-medium text-ink">Administrators</strong> run the platform.</li>
            </ul>
          </div>
          <p className="border-t border-line pt-5 text-muted">Nobody can approve their own points or review their own work, and every decision is written to an audit log.</p>
        </aside>
      </div>
    </div>
  )
}
