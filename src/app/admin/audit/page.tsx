import type { Metadata } from 'next'
import Link from 'next/link'
import { EmptyState, PageHeader, Table, Td, Th } from '@/components/ui/display'
import { requirePermission } from '@/lib/auth'
import { listAudit } from '@/lib/data/admin'
import { formatDateTime, humanize } from '@/lib/format'

export const metadata: Metadata = { title: 'Audit log' }
const ENTITIES = ['', 'profiles', 'member_roles', 'membership_applications', 'teams', 'team_memberships', 'tasks', 'task_assignments', 'point_ledger', 'activities', 'articles', 'governance_documents']

function summarise(details: Record<string, unknown>) {
  const entries = Object.entries(details).slice(0, 4)
  return entries.map(([k, v]) => {
    if (v && typeof v === 'object' && 'to' in (v as object)) return `${k}: ${JSON.stringify((v as { from: unknown }).from)} → ${JSON.stringify((v as { to: unknown }).to)}`
    return `${k}: ${typeof v === 'object' ? JSON.stringify(v).slice(0, 60) : String(v)}`
  }).join('; ')
}

export default async function AuditPage({ searchParams }: { searchParams: Promise<{ entity?: string; page?: string }> }) {
  await requirePermission('audit.view')
  const { entity = '', page = '0' } = await searchParams
  const p = Math.max(0, Number.parseInt(page, 10) || 0)
  const { rows, total, size } = await listAudit({ entity: ENTITIES.includes(entity) ? entity || undefined : undefined, page: p })
  const qs = (n: number) => `/admin/audit?${new URLSearchParams({ ...(entity && { entity }), page: String(n) })}`

  return (
    <>
      <PageHeader title="Audit log" description="Every privileged change, recorded by the database itself. Entries can’t be edited or deleted." />
      <form className="mb-6 flex gap-2">
        <label htmlFor="ent" className="sr-only">Record type</label>
        <select id="ent" name="entity" defaultValue={entity} className="field-input w-64">
          {ENTITIES.map((e) => <option key={e} value={e}>{e ? humanize(e) : 'All record types'}</option>)}
        </select>
        <button className="rounded-control border border-line bg-surface px-4 text-sm font-medium hover:border-ink/30">Filter</button>
      </form>
      {rows.length ? (
        <>
          <Table>
            <thead><tr><Th>When</Th><Th>Who</Th><Th>Action</Th><Th>Record</Th><Th>Change</Th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <Td className="tabular whitespace-nowrap text-muted">{formatDateTime(r.created_at)}</Td>
                  <Td>{r.actor}</Td>
                  <Td className="capitalize">{r.action.replace('_', ' ')}</Td>
                  <Td className="whitespace-nowrap">{humanize(r.entity_type)}</Td>
                  <Td className="max-w-md break-words text-left text-xs text-muted">{summarise(r.details)}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
          <div className="mt-4 flex items-center justify-between text-sm text-muted">
            <span className="tabular">{p * size + 1}–{Math.min((p + 1) * size, total)} of {total}</span>
            <span className="flex gap-4">
              {p > 0 && <Link href={qs(p - 1)} className="link">Newer</Link>}
              {(p + 1) * size < total && <Link href={qs(p + 1)} className="link">Older</Link>}
            </span>
          </div>
        </>
      ) : <EmptyState title="No audit entries yet" />}
    </>
  )
}
