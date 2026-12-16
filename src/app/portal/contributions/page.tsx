import type { Metadata } from 'next'
import { ActionForm, Field, Hidden } from '@/components/ui/form'
import { EmptyState, PageHeader, Panel, Stat, StatusBadge, Table, Td, Th } from '@/components/ui/display'
import { appealEntry, submitClaim } from '@/lib/actions/points'
import { requireActiveMember } from '@/lib/auth'
import { myContributionSummary, myLedger } from '@/lib/data/portal'
import { formatDate, humanize } from '@/lib/format'
import { CONTRIBUTION_CATEGORIES as CATEGORIES } from '@/lib/constants'

export const metadata: Metadata = { title: 'Contributions' }


export default async function ContributionsPage() {
  const viewer = await requireActiveMember()
  const [summary, ledger] = await Promise.all([myContributionSummary(), myLedger(viewer.id)])
  const appealed = new Set(ledger.filter((e) => e.source === 'appeal').map((e) => e.parent_entry_id))

  return (
    <>
      <PageHeader title="Contributions" description="Your contribution ledger. Points count once someone else approves them, and entries are never edited — corrections are added as new entries." />
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Approved points" value={summary.approved} />
        <Stat label="Awaiting review" value={summary.pending} />
        <Stat label="Entries" value={ledger.length} />
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_22rem]">
        <div>
          <h2 className="mb-4 text-h3 font-semibold">History</h2>
          {ledger.length ? (
            <Table>
              <thead><tr><Th>Date</Th><Th>Contribution</Th><Th>Points</Th><Th>Status</Th></tr></thead>
              <tbody>
                {ledger.map((e) => (
                  <tr key={e.id}>
                    <Td className="tabular whitespace-nowrap text-muted">{formatDate(e.created_at)}</Td>
                    <Td>
                      <p>{e.reason}</p>
                      <p className="text-xs text-muted">{humanize(e.source)} · {humanize(e.category)}{e.evidence_url && <> · <a href={e.evidence_url} className="link" target="_blank" rel="noopener noreferrer">evidence</a></>}</p>
                      {e.review_note && <p className="mt-1 text-xs text-muted">Reviewer: “{e.review_note}”</p>}
                      {e.status === 'rejected' && e.source !== 'appeal' && !appealed.has(e.id) && (
                        <details className="mt-2">
                          <summary className="cursor-pointer text-xs text-accent">Appeal this decision</summary>
                          <div className="mt-3">
                            <ActionForm action={appealEntry} submitLabel="Submit appeal" pendingLabel="Submitting…" variant="secondary">
                              <Hidden name="entry_id" value={e.id} />
                              <Field name="reason" label="Why should this be reconsidered?" as="textarea" rows={3} />
                            </ActionForm>
                          </div>
                        </details>
                      )}
                    </Td>
                    <Td className={`tabular font-medium ${e.points < 0 ? 'text-danger' : ''}`}>{e.points > 0 ? `+${e.points}` : e.points}</Td>
                    <Td><StatusBadge value={e.status} /></Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          ) : (
            <EmptyState title="No contributions yet">Complete a task or claim points for work you’ve done for the community.</EmptyState>
          )}
        </div>

        <Panel title="Claim points" description="For work outside assigned tasks. A council member reviews every claim.">
          <ActionForm action={submitClaim} submitLabel="Submit claim" pendingLabel="Submitting…" resetOnSuccess>
            <Field name="category" label="Type of contribution" as="select" defaultValue="general" options={CATEGORIES} />
            <Field name="points" label="Points requested" type="number" min={1} max={100} defaultValue={10} hint="Up to 100 per claim." />
            <Field name="reason" label="What did you do?" as="textarea" rows={4} required />
            <Field name="evidence_url" label="Evidence link" type="url" placeholder="https://" hint="Slides, repository, attendance sheet…" />
          </ActionForm>
        </Panel>
      </div>
    </>
  )
}
