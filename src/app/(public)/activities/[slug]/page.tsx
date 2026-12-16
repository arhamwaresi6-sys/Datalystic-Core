import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Badge } from '@/components/ui/display'
import { Markdown } from '@/components/ui/markdown'
import { getActivity } from '@/lib/data/public'
import { formatDate, formatDateTime, humanize } from '@/lib/format'

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const data = await getActivity((await params).slug)
  return { title: data?.activity.title ?? 'Activity', description: data?.activity.summary }
}

export default async function ActivityPage({ params }: Props) {
  const data = await getActivity((await params).slug)
  if (!data) notFound()
  const { activity: a, milestones, team } = data
  return (
    <article className="container py-14">
      <Link href="/activities" className="text-sm text-muted hover:text-ink">← All activities</Link>
      <div className="mt-6 grid gap-12 lg:grid-cols-[1fr_18rem]">
        <div>
          <div className="flex flex-wrap gap-2">
            <Badge>{humanize(a.kind)}</Badge>
            <Badge tone={a.status === 'active' ? 'signal' : a.status === 'planned' ? 'accent' : 'neutral'}>{humanize(a.status)}</Badge>
          </div>
          <h1 className="mt-4 max-w-3xl text-h1 font-semibold">{a.title}</h1>
          {a.summary && <p className="mt-4 max-w-measure text-lg text-muted">{a.summary}</p>}
          {a.body && <div className="mt-10 max-w-prose"><Markdown>{a.body}</Markdown></div>}

          {milestones.length > 0 && (
            <section className="mt-14 max-w-prose">
              <h2 className="text-h2 font-semibold">Milestones</h2>
              <ol className="mt-6 space-y-0 border-l border-line">
                {milestones.map((m) => (
                  <li key={m.id} className="relative pb-6 pl-6">
                    <span className={`absolute -left-[5px] top-1.5 size-2.5 rounded-full ${m.completed_at ? 'bg-signal' : 'border border-line bg-paper'}`} aria-hidden />
                    <p className="font-medium">{m.title} {m.completed_at && <span className="text-sm font-normal text-signal">· done</span>}</p>
                    {m.due_date && <p className="text-sm text-muted">Due {formatDate(m.due_date)}</p>}
                    {m.description && <p className="mt-1 text-muted">{m.description}</p>}
                  </li>
                ))}
              </ol>
            </section>
          )}
        </div>
        <aside className="h-fit rounded-panel border border-line bg-surface p-6">
          <dl className="space-y-4 text-sm">
            <div><dt className="text-muted">Starts</dt><dd className="font-medium">{formatDateTime(a.starts_at)}</dd></div>
            {a.ends_at && <div><dt className="text-muted">Ends</dt><dd className="font-medium">{formatDateTime(a.ends_at)}</dd></div>}
            {a.location && <div><dt className="text-muted">Where</dt><dd className="font-medium">{a.location}</dd></div>}
            {team && <div><dt className="text-muted">Run by</dt><dd><Link href={`/teams/${team.slug}`} className="link">{team.name}</Link></dd></div>}
          </dl>
          <p className="mt-6 border-t border-line pt-5 text-sm text-muted">
            Members take part through tasks in the <Link href="/portal" className="link">member portal</Link>. Not a member yet? <Link href="/join" className="link">Join us</Link>.
          </p>
        </aside>
      </div>
    </article>
  )
}
