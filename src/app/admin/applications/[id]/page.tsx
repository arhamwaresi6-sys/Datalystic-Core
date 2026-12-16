import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ActionForm, Field, Hidden } from '@/components/ui/form'
import { Badge, Notice, Panel, StatusBadge } from '@/components/ui/display'
import { reviewApplication } from '@/lib/actions/admin'
import { requirePermission } from '@/lib/auth'
import { getApplication, nameMap } from '@/lib/data/admin'
import { formatDate, formatDateTime, humanize } from '@/lib/format'

export const metadata: Metadata = { title: 'Application' }

export default async function ApplicationDetail({ params }: { params: Promise<{ id: string }> }) {
  const viewer = await requirePermission('applications.review')
  const a = await getApplication((await params).id)
  if (!a) notFound()
  const reviewer = a.reviewed_by ? (await nameMap([a.reviewed_by])).get(a.reviewed_by) : null
  const open = a.status === 'pending' || a.status === 'waitlisted'

  return (
    <>
      <Link href="/admin/applications" className="text-sm text-muted hover:text-ink">← Applications</Link>
      <div className="mt-4 flex flex-wrap items-start justify-between gap-4 border-b border-line pb-6">
        <div>
          <h1 className="text-h2 font-semibold">{a.full_name}</h1>
          <p className="text-muted">{a.profiles?.email} · applied {formatDate(a.created_at)}</p>
        </div>
        <StatusBadge value={a.status} />
      </div>
      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_22rem]">
        <div className="space-y-6">
          <Panel title="Motivation"><p className="reading whitespace-pre-line">{a.motivation}</p></Panel>
          <Panel title="Details">
            <dl className="grid gap-4 text-sm sm:grid-cols-2">
              <div><dt className="text-muted">Category</dt><dd>{humanize(a.membership_category)}</dd></div>
              <div><dt className="text-muted">Experience</dt><dd>{humanize(a.experience_level)}</dd></div>
              <div><dt className="text-muted">Affiliation</dt><dd>{a.affiliation || '—'}</dd></div>
              <div><dt className="text-muted">Portfolio</dt><dd>{a.portfolio_url ? <a href={a.portfolio_url} target="_blank" rel="noopener noreferrer nofollow" className="link break-all">{a.portfolio_url}</a> : '—'}</dd></div>
              <div className="sm:col-span-2"><dt className="text-muted">Interests</dt><dd className="mt-1 flex flex-wrap gap-1.5">{a.interests.length ? a.interests.map((i) => <Badge key={i}>{i}</Badge>) : '—'}</dd></div>
            </dl>
          </Panel>
        </div>
        <div>
          {a.applicant_id === viewer.id ? (
            <Notice tone="warn">This is your own application. Another reviewer must decide it.</Notice>
          ) : open ? (
            <Panel title="Decision">
              <ActionForm action={reviewApplication} submitLabel="Record decision" pendingLabel="Saving…">
                <Hidden name="application_id" value={a.id} />
                <Field name="decision" label="Decision" as="select" defaultValue="approved" options={[
                  { value: 'approved', label: 'Approve — activate membership' },
                  { value: 'waitlisted', label: 'Waitlist' },
                  { value: 'rejected', label: 'Reject' },
                ]} />
                <Field name="note" label="Note to the applicant" as="textarea" rows={4} hint="Required when rejecting. Sent in their notification." />
              </ActionForm>
            </Panel>
          ) : (
            <Panel title="Decided">
              <p className="text-sm">{humanize(a.status)} by {reviewer ?? 'a reviewer'} on {formatDateTime(a.reviewed_at)}.</p>
              {a.review_note && <p className="mt-3 text-sm text-muted">“{a.review_note}”</p>}
            </Panel>
          )}
        </div>
      </div>
    </>
  )
}
