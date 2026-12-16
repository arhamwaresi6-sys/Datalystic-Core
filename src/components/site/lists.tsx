import Link from 'next/link'
import type { Activity, Article, DirectoryMember } from '@/types/db'
import { Avatar, Badge } from '@/components/ui/display'
import { formatDate, humanize, ROLE_LABEL, storageUrl } from '@/lib/format'

export function SectionHeading({ title, intro, href, linkLabel }: { title: string; intro?: string; href?: string; linkLabel?: string }) {
  return (
    <div className="mb-8 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
      <div className="max-w-measure">
        <h2 className="text-h2 font-semibold">{title}</h2>
        {intro && <p className="mt-2 text-muted">{intro}</p>}
      </div>
      {href && <Link href={href} className="link text-sm">{linkLabel ?? 'See all'}</Link>}
    </div>
  )
}

export function PageIntro({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="border-b border-line pb-10 pt-16 md:pt-24">
      <h1 className="max-w-4xl text-h1 font-semibold">{title}</h1>
      {children && <div className="mt-5 max-w-measure text-lg text-muted">{children}</div>}
    </div>
  )
}

function dateRange(a: Activity) {
  if (!a.starts_at) return 'Date to be announced'
  const start = formatDate(a.starts_at)
  return a.ends_at && formatDate(a.ends_at) !== start ? `${start} – ${formatDate(a.ends_at)}` : start
}

export function ActivityList({ activities }: { activities: Activity[] }) {
  return (
    <ul className="divide-y divide-line border-y border-line">
      {activities.map((a) => (
        <li key={a.id}>
          <Link href={`/activities/${a.slug}`} className="group grid gap-2 py-6 md:grid-cols-[11rem_1fr_auto] md:items-baseline md:gap-8">
            <span className="tabular text-sm text-muted">{dateRange(a)}</span>
            <span>
              <span className="block text-h3 font-semibold group-hover:text-accent">{a.title}</span>
              {a.summary && <span className="mt-1 block max-w-measure text-muted">{a.summary}</span>}
            </span>
            <span className="flex gap-2">
              <Badge>{humanize(a.kind)}</Badge>
              {a.status !== 'planned' && <Badge tone={a.status === 'active' ? 'signal' : 'neutral'}>{humanize(a.status)}</Badge>}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  )
}

export function ArticleList({ articles }: { articles: Pick<Article, 'id' | 'slug' | 'title' | 'excerpt' | 'category' | 'published_at'>[] }) {
  return (
    <ul className="grid gap-x-10 gap-y-12 md:grid-cols-2">
      {articles.map((a) => (
        <li key={a.id}>
          <Link href={`/articles/${a.slug}`} className="group block">
            <span className="text-sm text-muted">{humanize(a.category)} · {formatDate(a.published_at)}</span>
            <span className="mt-2 block font-serif text-[1.6rem] font-medium leading-tight group-hover:text-accent">{a.title}</span>
            {a.excerpt && <span className="mt-2 block text-muted">{a.excerpt}</span>}
          </Link>
        </li>
      ))}
    </ul>
  )
}

export function MemberGrid({ members, showRole = true }: { members: DirectoryMember[]; showRole?: boolean }) {
  return (
    <ul className="grid gap-px overflow-hidden rounded-panel border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
      {members.map((m) => {
        const top = m.roles.find((r) => r !== 'member')
        const body = (
          <div className="flex h-full gap-4 bg-surface p-5">
            <Avatar name={m.full_name} src={storageUrl('avatars', m.avatar_path)} size={48} />
            <div className="min-w-0">
              <p className="font-semibold">{m.full_name || 'Member'}</p>
              {m.headline && <p className="text-sm text-muted">{m.headline}</p>}
              {showRole && top && <p className="mt-2 text-sm text-accent">{ROLE_LABEL[top]}</p>}
            </div>
          </div>
        )
        return <li key={m.id}>{m.handle ? <Link href={`/people/${m.handle}`} className="block h-full hover:[&>div]:bg-sunken/60">{body}</Link> : body}</li>
      })}
    </ul>
  )
}
