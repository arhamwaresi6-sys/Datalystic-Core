import type { Metadata } from 'next'
import Link from 'next/link'
import { MemberGrid, PageIntro } from '@/components/site/lists'
import { EmptyState } from '@/components/ui/display'
import { listMembers } from '@/lib/data/public'

export const metadata: Metadata = { title: 'Executive Council' }

export default async function CouncilPage() {
  const council = await listMembers({ role: 'executive_council' })
  return (
    <div className="container">
      <PageIntro title="Executive Council">
        The council reviews membership applications, approves contribution points, publishes governance documents and sets the community’s direction. Its powers are defined in our <Link href="/governance" className="link">governance documents</Link>.
      </PageIntro>
      <div className="mt-10">
        {council.length ? (
          <MemberGrid members={council} showRole={false} />
        ) : (
          <EmptyState title="Council members are not listed yet">
            Council members appear here once they are appointed and choose to make their profile public.
          </EmptyState>
        )}
      </div>
    </div>
  )
}
