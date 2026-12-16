import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ActionForm, Checkbox, Field, Hidden } from '@/components/ui/form'
import { Badge, EmptyState, PageHeader, Panel } from '@/components/ui/display'
import { removeTeamMember, setTeamMember, updateTeam } from '@/lib/actions/admin'
import { requirePermission } from '@/lib/auth'
import { activeMembers, getTeamAdmin } from '@/lib/data/admin'
import { formatDate } from '@/lib/format'

export const metadata: Metadata = { title: 'Team' }

export default async function TeamAdmin({ params }: { params: Promise<{ id: string }> }) {
  await requirePermission('teams.manage')
  const data = await getTeamAdmin((await params).id)
  if (!data) notFound()
  const { team: t, members } = data
  const inTeam = new Set(members.map((m) => m.member_id))
  const candidates = (await activeMembers()).filter((m) => !inTeam.has(m.id))

  return (
    <>
      <Link href="/admin/teams" className="text-sm text-muted hover:text-ink">← Teams</Link>
      <div className="mt-4"><PageHeader title={t.name} description={<Link href={`/teams/${t.slug}`} className="link">View public page</Link>} /></div>
      <div className="grid gap-6 lg:grid-cols-[1fr_24rem]">
        <Panel title={`Members (${members.length})`}>
          {members.length ? (
            <ul className="divide-y divide-line">
              {members.map((m) => (
                <li key={m.member_id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <div>
                    <Link href={`/admin/members/${m.member_id}`} className="font-medium hover:text-accent">{m.name}</Link>
                    <span className="ml-2 text-xs text-muted">joined {formatDate(m.joined_at)}</span>
                    {m.team_role === 'coordinator' && <Badge tone="accent" className="ml-2">Coordinator</Badge>}
                  </div>
                  <div className="flex gap-2">
                    <ActionForm action={setTeamMember} submitLabel={m.team_role === 'coordinator' ? 'Make member' : 'Make coordinator'} pendingLabel="…" variant="ghost" inline>
                      <Hidden name="team_id" value={t.id} /><Hidden name="member_id" value={m.member_id} />
                      <Hidden name="team_role" value={m.team_role === 'coordinator' ? 'member' : 'coordinator'} />
                    </ActionForm>
                    <ActionForm action={removeTeamMember} submitLabel="Remove" pendingLabel="…" variant="danger" inline confirm={`Remove ${m.name} from ${t.name}?`}>
                      <Hidden name="team_id" value={t.id} /><Hidden name="member_id" value={m.member_id} />
                    </ActionForm>
                  </div>
                </li>
              ))}
            </ul>
          ) : <EmptyState title="No members yet">Add members with the form.</EmptyState>}
        </Panel>

        <div className="space-y-6">
          <Panel title="Add a member">
            {candidates.length ? (
              <ActionForm action={setTeamMember} submitLabel="Add to team" pendingLabel="Adding…" resetOnSuccess>
                <Hidden name="team_id" value={t.id} />
                <Field name="member_id" label="Member" as="select" options={[{ value: '', label: 'Choose a member…' }, ...candidates.map((c) => ({ value: c.id, label: c.full_name || 'Member' }))]} />
                <Field name="team_role" label="Role in team" as="select" defaultValue="member" options={[{ value: 'member', label: 'Member' }, { value: 'coordinator', label: 'Coordinator' }]} />
              </ActionForm>
            ) : <p className="text-sm text-muted">Every active member is already in this team.</p>}
          </Panel>
          <Panel title="Details">
            <ActionForm action={updateTeam} submitLabel="Save team">
              <Hidden name="id" value={t.id} />
              <Field name="name" label="Name" defaultValue={t.name} required />
              <Field name="slug" label="Web address" defaultValue={t.slug} required />
              <Field name="focus_area" label="Focus area" defaultValue={t.focus_area} />
              <Field name="summary" label="Summary" defaultValue={t.summary} />
              <Field name="description" label="Description" as="textarea" rows={5} defaultValue={t.description} />
              <Checkbox name="is_active" label="Active and publicly listed" defaultChecked={t.is_active} />
            </ActionForm>
          </Panel>
        </div>
      </div>
    </>
  )
}
