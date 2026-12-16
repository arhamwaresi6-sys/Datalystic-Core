import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { ActionForm, Field, Hidden } from '@/components/ui/form'
import { EmptyState, PageHeader, Panel, StatusBadge, Table, Td, Th } from '@/components/ui/display'
import { proposePoints, reviewPoints } from '@/lib/actions/points'
import { requireStaff } from '@/lib/auth'
import { CONTRIBUTION_CATEGORIES } from '@/lib/constants'
import { activeMembers, listLedger, nameMap } from '@/lib/data/admin'
import { createClient } from '@/lib/supabase/server'
import { formatDate, humanize } from '@/lib/format'

export const metadata: Metadata = { title: 'Contributions' }

export default async function ContributionsAdmin() {
  const viewer = await requireStaff()
  const canReview = viewer.can('points.review')
  if (!canReview && !viewer.can('points.award')) redirect('/admin?denied=1')

  const [pending, decided] = await Promise.all([listLedger('pending'), canReview ? listLedger('decided') : Promise.resolve([])])

  // Coordinators may only propose for members of their own teams
  let candidates: { id: string; full_name: string }[]
  if (canReview) {
    candidates = (await activeMembers()).filter((m) => m.id !== viewer.id)
  } else {
    const supabase = await createClient()
    const { data } = await supabase.from('team_memberships').select('member_id').in('team_id', viewer.coordinatesTeams)
    const names = await nameMap((data ?? []).map((r) => r.member_id as string).filter((id) => id !== viewer.id))
    candidates = [...names].map(([id, full_name]) => ({ id, full_name }))
  }

  return (
    <>
      <PageHeader title="Contributions" description="Nobody can approve points for themselves, and points someone proposes must be approved by a different reviewer." />
      <div className="grid gap-8 xl:grid-cols-[1fr_22rem]">
        <div className="space-y-8">
          <section>
            <h2 className="mb-4 text-h3 font-semibold">Awaiting review <span className="tabular text-muted">{pending.length}</span></h2>
            {pending.length ? (
              <ul className="space-y-3">
                {pending.map((e) => {
                  const blocked = e.member_id === viewer.id || (e.requested_by === viewer.id && (e.source === 'manual' || e.source === 'adjustment'))
                  return (
                    <li key={e.id} className="rounded-panel border border-line bg-surface p-5">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <p className="font-medium">{e.member} <span className="tabular ml-1 text-accent">{e.points > 0 ? `+${e.points}` : e.points}</span></p>
                          <p className="mt-1">{e.reason}</p>
                          <p className="mt-1 text-xs text-muted">
                            {humanize(e.source)} · {humanize(e.category)} · {formatDate(e.created_at)}{e.requester && e.requested_by !== e.member_id && ` · proposed by ${e.requester}`}
                            {e.evidence_url && <> · <a href={e.evidence_url} target="_blank" rel="noopener noreferrer nofollow" className="link">evidence</a></>}
                          </p>
                        </div>
                        <StatusBadge value={e.source === 'appeal' ? 'appeal' : 'pending'} />
                      </div>
                      {canReview && (blocked ? (
                        <p className="mt-4 text-sm text-muted">{e.member_id === viewer.id ? 'These are your own points — another reviewer must decide.' : 'You proposed this — another reviewer must approve it.'}</p>
                      ) : (
                        <div className="mt-4 grid gap-3 border-t border-line pt-4 sm:grid-cols-[1fr_auto]">
                          <ActionForm action={reviewPoints} submitLabel="Reject" pendingLabel="…" variant="danger" inline>
                            <Hidden name="entry_id" value={e.id} /><Hidden name="decision" value="reject" />
                            <Field name="note" label="Reason for rejecting" className="min-w-[14rem] flex-1" />
                          </ActionForm>
                          <ActionForm action={reviewPoints} submitLabel="Approve" pendingLabel="…" inline className="self-end">
                            <Hidden name="entry_id" value={e.id} /><Hidden name="decision" value="approve" />
                          </ActionForm>
                        </div>
                      ))}
                    </li>
                  )
                })}
              </ul>
            ) : <EmptyState title="The review queue is empty" />}
          </section>

          {canReview && (
            <section>
              <h2 className="mb-4 text-h3 font-semibold">Recent decisions</h2>
              {decided.length ? (
                <Table>
                  <thead><tr><Th>Member</Th><Th>Contribution</Th><Th>Points</Th><Th>Reviewed by</Th><Th>Status</Th></tr></thead>
                  <tbody>
                    {decided.slice(0, 50).map((e) => (
                      <tr key={e.id}>
                        <Td className="font-medium">{e.member}</Td>
                        <Td><p>{e.reason}</p><p className="text-xs text-muted">{humanize(e.source)} · {formatDate(e.reviewed_at)}</p></Td>
                        <Td className="tabular">{e.points}</Td>
                        <Td className="text-muted">{e.reviewer ?? '—'}</Td>
                        <Td><StatusBadge value={e.status} /></Td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              ) : <EmptyState title="No decisions yet" />}
            </section>
          )}
        </div>

        <Panel title="Propose points" description={canReview ? 'Another reviewer will need to approve this.' : 'For members of your teams. The council approves.'}>
          {candidates.length ? (
            <ActionForm action={proposePoints} submitLabel="Propose" pendingLabel="Saving…" resetOnSuccess>
              <Field name="member_id" label="Member" as="select" options={[{ value: '', label: 'Choose a member…' }, ...candidates.map((m) => ({ value: m.id, label: m.full_name || 'Member' }))]} />
              <Field name="category" label="Category" as="select" defaultValue="general" options={CONTRIBUTION_CATEGORIES} />
              <Field name="points" label="Points" type="number" min={-1000} max={1000} defaultValue={10} hint="Negative values are recorded as adjustments and need a referenced entry ID." />
              <Field name="reason" label="Reason" as="textarea" rows={3} required />
              <Field name="evidence_url" label="Evidence link" type="url" placeholder="https://" />
              <Field name="parent_entry_id" label="Adjusts entry (ID, optional)" placeholder="Leave empty for a new award" />
            </ActionForm>
          ) : <p className="text-sm text-muted">No eligible members.</p>}
        </Panel>
      </div>
    </>
  )
}
