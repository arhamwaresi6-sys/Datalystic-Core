import type { Metadata } from 'next'
import Link from 'next/link'
import { ButtonLink } from '@/components/ui/button'
import { EmptyState, PageHeader, StatusBadge, Table, Td, Th } from '@/components/ui/display'
import { requirePermission } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { formatDate, humanize } from '@/lib/format'
import type { Activity } from '@/types/db'

export const metadata: Metadata = { title: 'Activities' }

export default async function ActivitiesAdmin() {
  await requirePermission('activities.manage')
  const supabase = await createClient()
  const { data } = await supabase.from('activities').select('*, teams(name)').order('created_at', { ascending: false })
  const rows = (data ?? []) as (Activity & { teams: { name: string } | null })[]
  return (
    <>
      <PageHeader title="Activities" description="Events and projects shown on the public Activities page." actions={<ButtonLink href="/admin/activities/new">New activity</ButtonLink>} />
      {rows.length ? (
        <Table>
          <thead><tr><Th>Activity</Th><Th>Type</Th><Th>Team</Th><Th>Starts</Th><Th>Status</Th></tr></thead>
          <tbody>
            {rows.map((a) => (
              <tr key={a.id} className="hover:bg-sunken/40">
                <Td><Link href={`/admin/activities/${a.id}`} className="font-medium hover:text-accent">{a.title}</Link>{!a.is_public && <span className="block text-xs text-muted">Members only</span>}</Td>
                <Td>{humanize(a.kind)}</Td>
                <Td className="text-muted">{a.teams?.name ?? 'Community'}</Td>
                <Td className="tabular">{formatDate(a.starts_at)}</Td>
                <Td><StatusBadge value={a.status} /></Td>
              </tr>
            ))}
          </tbody>
        </Table>
      ) : <EmptyState title="No activities yet" action={<ButtonLink href="/admin/activities/new">Create the first activity</ButtonLink>} />}
    </>
  )
}
