import type { Metadata } from 'next'
import Link from 'next/link'
import { EmptyState, PageHeader, StatusBadge, Table, Td, Th } from '@/components/ui/display'
import { cn } from '@/components/ui/cn'
import { requirePermission } from '@/lib/auth'
import { listApplications } from '@/lib/data/admin'
import { formatDate, humanize } from '@/lib/format'

export const metadata: Metadata = { title: 'Applications' }
const TABS = ['pending', 'waitlisted', 'approved', 'rejected', 'all']

export default async function ApplicationsPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requirePermission('applications.review')
  const { status = 'pending' } = await searchParams
  const current = TABS.includes(status) ? status : 'pending'
  const apps = await listApplications(current)
  return (
    <>
      <PageHeader title="Membership applications" description="Approving an application activates the account and grants the Member role." />
      <nav aria-label="Status" className="mb-6 flex flex-wrap gap-1 border-b border-line">
        {TABS.map((t) => (
          <Link key={t} href={`/admin/applications?status=${t}`} aria-current={t === current ? 'page' : undefined}
            className={cn('-mb-px border-b-2 px-4 py-2.5 text-sm capitalize', t === current ? 'border-accent font-medium' : 'border-transparent text-muted hover:text-ink')}>{t}</Link>
        ))}
      </nav>
      {apps.length ? (
        <Table>
          <thead><tr><Th>Applicant</Th><Th>Category</Th><Th>Experience</Th><Th>Submitted</Th><Th>Status</Th></tr></thead>
          <tbody>
            {apps.map((a) => (
              <tr key={a.id} className="hover:bg-sunken/40">
                <Td><Link href={`/admin/applications/${a.id}`} className="font-medium hover:text-accent">{a.full_name}</Link>{a.affiliation && <span className="block text-xs text-muted">{a.affiliation}</span>}</Td>
                <Td>{humanize(a.membership_category)}</Td>
                <Td>{humanize(a.experience_level)}</Td>
                <Td className="tabular">{formatDate(a.created_at)}</Td>
                <Td><StatusBadge value={a.status} /></Td>
              </tr>
            ))}
          </tbody>
        </Table>
      ) : <EmptyState title={`No ${current === 'all' ? '' : current + ' '}applications`} />}
    </>
  )
}
