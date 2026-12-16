import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { ActionForm, Field } from '@/components/ui/form'
import { Notice, PageHeader, Panel, StatusBadge } from '@/components/ui/display'
import { submitApplication } from '@/lib/actions/profile'
import { requireViewer } from '@/lib/auth'
import { myApplications } from '@/lib/data/portal'
import { formatDate, humanize } from '@/lib/format'

export const metadata: Metadata = { title: 'Membership application' }

export default async function ApplicationPage() {
  const viewer = await requireViewer()
  if (viewer.isActive) redirect('/portal')
  const apps = await myApplications(viewer.id)
  const open = apps.find((a) => a.status === 'pending' || a.status === 'waitlisted')
  const lastRejected = apps.find((a) => a.status === 'rejected')

  return (
    <>
      <PageHeader title="Membership application" description="The Executive Council reads every application. Be specific about what you want to work on." />
      {open ? (
        <Panel title="Your application is under review" actions={<StatusBadge value={open.status} />}>
          <dl className="grid gap-4 text-sm sm:grid-cols-2">
            <div><dt className="text-muted">Submitted</dt><dd>{formatDate(open.created_at)}</dd></div>
            <div><dt className="text-muted">Category</dt><dd>{humanize(open.membership_category)}</dd></div>
            <div><dt className="text-muted">Experience</dt><dd>{humanize(open.experience_level)}</dd></div>
            <div><dt className="text-muted">Interests</dt><dd>{open.interests.join(', ') || '—'}</dd></div>
          </dl>
          <p className="mt-5 whitespace-pre-line border-t border-line pt-5 text-sm">{open.motivation}</p>
          {open.review_note && <div className="mt-5"><Notice>Note from the council: {open.review_note}</Notice></div>}
        </Panel>
      ) : (
        <div className="max-w-2xl space-y-6">
          {lastRejected && (
            <Notice tone="warn">
              Your application from {formatDate(lastRejected.created_at)} was not approved.{lastRejected.review_note && <> The council wrote: “{lastRejected.review_note}”</>} You’re welcome to apply again.
            </Notice>
          )}
          <ActionForm action={submitApplication} submitLabel="Submit application" pendingLabel="Submitting…">
            <Field name="full_name" label="Full name" defaultValue={viewer.profile.full_name} required />
            <Field name="affiliation" label="University, company or organisation" hint="Optional." />
            <div className="grid gap-5 sm:grid-cols-2">
              <Field name="membership_category" label="I am a" as="select" defaultValue="student" options={[
                { value: 'student', label: 'Student' }, { value: 'professional', label: 'Working professional' }, { value: 'researcher', label: 'Researcher' },
              ]} />
              <Field name="experience_level" label="Data science experience" as="select" defaultValue="beginner" options={[
                { value: 'beginner', label: 'Beginner' }, { value: 'intermediate', label: 'Intermediate' }, { value: 'advanced', label: 'Advanced' }, { value: 'expert', label: 'Expert' },
              ]} />
            </div>
            <Field name="interests" label="Areas of interest" placeholder="machine learning, statistics, NLP" hint="Separate with commas, up to 12." />
            <Field name="motivation" label="Why do you want to join?" as="textarea" rows={7} required hint="What would you like to work on or learn? At least 50 characters." />
            <Field name="portfolio_url" label="Portfolio, GitHub or LinkedIn" type="url" placeholder="https://" />
          </ActionForm>
        </div>
      )}
    </>
  )
}
