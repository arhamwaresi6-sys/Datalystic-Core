import type { Metadata } from 'next'
import Link from 'next/link'
import { Avatar, Badge, EmptyState, PageHeader, StatusBadge, Table, Td, Th } from '@/components/ui/display'
import { requirePermission } from '@/lib/auth'
import { listProfiles } from '@/lib/data/admin'
import { formatDate, ROLE_LABEL, storageUrl } from '@/lib/format'

export const metadata: Metadata = { title: 'Members' }
const STATUSES = ['', 'active', 'pending', 'suspended', 'alumni']

export default async function MembersPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string }> }) {
  await requirePermission('members.view_all')
  const { q, status } = await searchParams
  const members = await listProfiles({ q, status: status && STATUSES.includes(status) ? status : undefined })
  return (
    <>
      <PageHeader title="Members" description="Every account, including people who registered but haven’t been approved." />
      <form className="mb-6 flex flex-wrap gap-2" role="search">
        <label className="sr-only" htmlFor="mq">Search</label>
        <input id="mq" name="q" defaultValue={q} placeholder="Name, email or handle" className="field-input max-w-xs" />
        <label className="sr-only" htmlFor="ms">Status</label>
        <select id="ms" name="status" defaultValue={status ?? ''} className="field-input w-40">
          {STATUSES.map((s) => <option key={s} value={s}>{s ? s[0]!.toUpperCase() + s.slice(1) : 'Any status'}</option>)}
        </select>
        <button className="rounded-control border border-line bg-surface px-4 text-sm font-medium hover:border-ink/30">Filter</button>
      </form>
      {members.length ? (
        <Table>
          <thead><tr><Th>Member</Th><Th>Roles</Th><Th>Joined</Th><Th>Status</Th></tr></thead>
          <tbody>
            {members.map((m) => (
              <tr key={m.id} className="hover:bg-sunken/40">
                <Td>
                  <Link href={`/admin/members/${m.id}`} className="flex items-center gap-3">
                    <Avatar name={m.full_name || m.email} src={storageUrl('avatars', m.avatar_path)} size={32} />
                    <span><span className="block font-medium hover:text-accent">{m.full_name || '(no name)'}</span><span className="block text-xs text-muted">{m.email}</span></span>
                  </Link>
                </Td>
                <Td><span className="flex flex-wrap gap-1">{m.member_roles.filter((r) => r.role_key !== 'member').map((r) => <Badge key={r.role_key} tone="accent">{ROLE_LABEL[r.role_key]}</Badge>)}</span></Td>
                <Td className="tabular">{formatDate(m.joined_at ?? m.created_at)}</Td>
                <Td><StatusBadge value={m.status} /></Td>
              </tr>
            ))}
          </tbody>
        </Table>
      ) : <EmptyState title="No members match these filters" />}
    </>
  )
}
