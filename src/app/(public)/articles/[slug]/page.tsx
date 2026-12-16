import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Avatar, Badge } from '@/components/ui/display'
import { Markdown } from '@/components/ui/markdown'
import { getArticle } from '@/lib/data/public'
import { formatDate, humanize, storageUrl } from '@/lib/format'

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const data = await getArticle((await params).slug)
  return { title: data?.article.title ?? 'Article', description: data?.article.excerpt }
}

export default async function ArticlePage({ params }: Props) {
  const data = await getArticle((await params).slug)
  if (!data) notFound()
  const { article: a, author } = data
  const cover = storageUrl('article-covers', a.cover_path)
  const words = a.body.split(/\s+/).length
  return (
    <article className="container max-w-[46rem] py-14">
      <Link href="/articles" className="text-sm text-muted hover:text-ink">← Articles</Link>
      <p className="mt-8 text-sm text-muted">{humanize(a.category)} · {formatDate(a.published_at)} · {Math.max(1, Math.round(words / 220))} min read</p>
      <h1 className="mt-3 font-serif text-[clamp(2.2rem,4.5vw,3.4rem)] font-medium leading-[1.08] tracking-[-0.02em]">{a.title}</h1>
      {a.excerpt && <p className="mt-5 text-xl text-muted">{a.excerpt}</p>}
      {author && (
        <div className="mt-8 flex items-center gap-3 border-y border-line py-4">
          <Avatar name={author.full_name} src={storageUrl('avatars', author.avatar_path)} size={40} />
          <div className="text-sm">
            {author.handle ? <Link href={`/people/${author.handle}`} className="font-medium hover:text-accent">{author.full_name}</Link> : <span className="font-medium">{author.full_name}</span>}
            {author.headline && <p className="text-muted">{author.headline}</p>}
          </div>
        </div>
      )}
      {cover && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={cover} alt="" className="mt-10 w-full rounded-panel border border-line" />
      )}
      <div className="mt-10"><Markdown>{a.body}</Markdown></div>
      {a.tags.length > 0 && <ul className="mt-12 flex flex-wrap gap-2">{a.tags.map((t) => <li key={t}><Badge>{t}</Badge></li>)}</ul>}
    </article>
  )
}
