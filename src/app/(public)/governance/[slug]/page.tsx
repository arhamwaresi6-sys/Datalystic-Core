import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Markdown } from '@/components/ui/markdown'
import { getGovernanceDoc } from '@/lib/data/public'
import { formatDate, humanize } from '@/lib/format'

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const d = await getGovernanceDoc((await params).slug)
  return { title: d?.title ?? 'Governance' }
}

export default async function GovernanceDocPage({ params }: Props) {
  const d = await getGovernanceDoc((await params).slug)
  if (!d) notFound()
  return (
    <article className="container max-w-[46rem] py-14">
      <Link href="/governance" className="text-sm text-muted hover:text-ink">← Governance</Link>
      <p className="mt-8 text-sm text-muted">{humanize(d.category)} · version {d.version}{d.effective_date && ` · effective ${formatDate(d.effective_date)}`}</p>
      <h1 className="mt-3 text-h1 font-semibold">{d.title}</h1>
      {d.summary && <p className="mt-4 text-lg text-muted">{d.summary}</p>}
      <div className="mt-10 border-t border-line pt-10"><Markdown>{d.body}</Markdown></div>
      <p className="mt-12 text-sm text-muted">Last updated {formatDate(d.updated_at)}</p>
    </article>
  )
}
