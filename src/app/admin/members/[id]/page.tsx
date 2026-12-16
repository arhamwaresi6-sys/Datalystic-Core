import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ActionForm, Field, Hidden } from '@/components/ui/form'
import { Avatar, Badge, PageHeader, Panel, StatusBadge } from '@/components/ui/display'
import { setRole, updateMember } from '@/lib/actions/admin'
import { requirePermission } from '@/lib/auth'
import { getProfileDetail } from '@/lib/data/admin'
import { formatDate, ROLE_LABEL, storageUrl } from '@/lib/format'

export const metadata: Metadata = { title: 'Member' }
const ASSIGNABLE = ['reviewer', 'team_coordinator', 'executive_council', 'administrator']

export default async function MemberDetail({ params }: { params: Promise<{ id: string }> }) {
  const viewer = await requirePermission('members.view_all')
  const d = await getProfileDetail((await params).id)
  if (!d) notFound()
  const { profile: p } = d
  const self = p.id === viewer.id

  return (
    <>
      <Link href="/admin/members" className="text-sm text-muted hover:text-ink">← Members</Link>
      <div className="mt-4">
        <PageHeader
          title={p.full_name || p.email}
          description={<span className="flex items-center gap-2">{p.email} <StatusBadge value={p.status} /></span>}
          actions={<Avatar name={p.full_name || p.email} src={storageUrl('avatars', p.avatar_path)} size={56} />}
        />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Summary">
          <dl className="grid gap-4 text-sm sm:grid-cols-2">
            <div><dt className="text-muted">Registered</dt><dd>{formatDate(p.created_at)}</dd></div>
            <div><dt className="text-muted">Member since</dt><dd>{formatDate(p.joined_at)}</dd></div>
            <div><dt className="text-muted">Approved points</dt><dd className="tabular font-medium">{d.approved}</dd></div>
            <div><dt className="text-muted">Public profile</dt><dd>{p.is_public ? (p.handle ? <Link href={`/people/${p.handle}`} className="link">/people/{p.handle}</Link> : 'Yes') : 'Hidden'}</dd></div>
            <div className="sm:col-span-2"><dt className="text-muted">Teams</dt><dd className="mt-1 flex flex-wrap gap-1.5">{d.teams.length ? d.teams.map((t) => <Badge key={t.teams.id} tone={t.team_role === 'coordinator' ? 'accent' : 'neutral'}>{t.teams.name}{t.team_role === 'coordinator' && ' (coordinator)'}</Badge>) : '—'}</dd></div>
          </dl>
          {p.headline && <p className="mt-5 border-t border-line pt-4 text-sm">{p.headline}</p>}
        </Panel>

        {viewer.can('members.manage') && (
          <Panel title="Membership" description={self ? 'You can’t suspend your own account.' : 'Status changes are written to the audit log.'}>
            <ActionForm action={updateMember} submitLabel="Save membership">
              <Hidden name="member_id" value={p.id} />
              <div className="grid gap-5 sm:grid-cols-2">
                <Field name="status" label="Status" as="select" defaultValue={p.status} options={['pending', 'active', 'suspended', 'alumni'].map((s) => ({ value: s, label: s[0]!.toUpperCase() + s.slice(1) }))} />
                <Field name="membership_category" label="Category" as="select" defaultValue={p.membership_category} options={['student', 'professional', 'researcher', 'honorary'].map((s) => ({ value: s, label: s[0]!.toUpperCase() + s.slice(1) }))} />
              </div>
            </ActionForm>
          </Panel>
        )}

        {viewer.can('roles.manage') && (
          <Panel title="Roles" description="Team Coordinator is also granted automatically when someone is made a team coordinator." className="lg:col-span-2">
            <ul className="divide-y divide-line">
              {ASSIGNABLE.map((r) => {
                const has = d.roles.includes(r)
                return (
                  <li key={r} className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
                    <span className={has ? 'font-medium' : 'text-muted'}>{ROLE_LABEL[r]}</span>
                    <ActionForm action={setRole} submitLabel={has ? 'Remove' : 'Grant'} pendingLabel="…" variant={has ? 'danger' : 'secondary'} inline
                      confirm={has ? `Remove the ${ROLE_LABEL[r]} role?` : `Grant the ${ROLE_LABEL[r]} role?`}>
                      <Hidden name="member_id" value={p.id} />
                      <Hidden name="role" value={r} />
                      <Hidden name="grant" value={has ? 'false' : 'true'} />
                    </ActionForm>
                  </li>
                )
              })}
            </ul>
          </Panel>
        )}
      </div>
    </>
  )
}
