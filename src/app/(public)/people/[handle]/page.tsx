import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Avatar, Badge } from '@/components/ui/display'
import { getMemberByHandle } from '@/lib/data/public'
import { formatDate, humanize, ROLE_LABEL, storageUrl } from '@/lib/format'

type Props = { params: Promise<{ handle: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const m = await getMemberByHandle((await params).handle)
  return { title: m?.full_name ?? 'Member' }
}

export default async function MemberProfilePage({ params }: Props) {
  const m = await getMemberByHandle((await params).handle)
  if (!m) notFound()
  const links = [
    m.website_url && { label: 'Website', href: m.website_url },
    m.github_url && { label: 'GitHub', href: m.github_url },
    m.linkedin_url && { label: 'LinkedIn', href: m.linkedin_url },
  ].filter(Boolean) as { label: string; href: string }[]

  return (
    <div className="container max-w-4xl py-16">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
        <Avatar name={m.full_name} src={storageUrl('avatars', m.avatar_path)} size={96} />
        <div>
          <h1 className="text-h1 font-semibold">{m.full_name}</h1>
          {m.headline && <p className="mt-1 text-lg text-muted">{m.headline}</p>}
          <div className="mt-3 flex flex-wrap gap-2">
            {m.roles.filter((r) => r !== 'member').map((r) => <Badge key={r} tone="accent">{ROLE_LABEL[r]}</Badge>)}
            <Badge>{humanize(m.membership_category)}</Badge>
          </div>
        </div>
      </div>
      <dl className="mt-10 grid gap-6 border-y border-line py-6 sm:grid-cols-3">
        <div><dt className="text-sm text-muted">Contribution points</dt><dd className="tabular text-2xl font-semibold">{m.points}</dd></div>
        <div><dt className="text-sm text-muted">Member since</dt><dd className="text-lg">{formatDate(m.joined_at)}</dd></div>
        {m.location && <div><dt className="text-sm text-muted">Based in</dt><dd className="text-lg">{m.location}</dd></div>}
      </dl>
      {m.bio && <p className="reading mt-10 max-w-prose whitespace-pre-line">{m.bio}</p>}
      {m.expertise.length > 0 && (
        <div className="mt-10">
          <h2 className="font-semibold">Expertise</h2>
          <ul className="mt-3 flex flex-wrap gap-2">{m.expertise.map((e) => <li key={e}><Badge>{e}</Badge></li>)}</ul>
        </div>
      )}
      {links.length > 0 && (
        <ul className="mt-10 flex gap-6">{links.map((l) => <li key={l.label}><a href={l.href} rel="noopener noreferrer nofollow" target="_blank" className="link">{l.label}</a></li>)}</ul>
      )}
    </div>
  )
}
