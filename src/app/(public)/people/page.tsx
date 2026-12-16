import type { Metadata } from 'next'
import Link from 'next/link'
import { MemberGrid, PageIntro } from '@/components/site/lists'
import { EmptyState } from '@/components/ui/display'
import { ButtonLink } from '@/components/ui/button'
import { listMembers } from '@/lib/data/public'

export const metadata: Metadata = { title: 'People' }

export default async function PeoplePage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams
  const members = await listMembers({ q })
  return (
    <div className="container">
      <PageIntro title="People">
        Members who have chosen to make their profile public. See also the <Link href="/council" className="link">Executive Council</Link> and our <Link href="/teams" className="link">teams</Link>.
      </PageIntro>
      <form className="mt-8 flex max-w-md gap-2" role="search">
        <label htmlFor="q" className="sr-only">Search members</label>
        <input id="q" name="q" defaultValue={q} placeholder="Search by name or headline" className="field-input" />
        <button className="rounded-control border border-line bg-surface px-4 text-sm font-medium hover:border-ink/30">Search</button>
      </form>
      <div className="mt-8">
        {members.length ? (
          <MemberGrid members={members} />
        ) : (
          <EmptyState title={q ? `No public members match “${q}”` : 'No public profiles yet'} action={!q && <ButtonLink href="/join" variant="secondary">Become a member</ButtonLink>}>
            {q ? 'Try a different name.' : 'Members choose whether their profile is public. Profiles will appear here as members publish them.'}
          </EmptyState>
        )}
      </div>
    </div>
  )
}
