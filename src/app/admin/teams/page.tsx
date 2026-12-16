import type { Metadata } from 'next'
import Link from 'next/link'
import { ActionForm, Checkbox, Field } from '@/components/ui/form'
import { EmptyState, PageHeader, Panel, StatusBadge, Table, Td, Th } from '@/components/ui/display'
import { createTeam } from '@/lib/actions/admin'
import { requirePermission } from '@/lib/auth'
import { listAllTeams } from '@/lib/data/admin'

export const metadata: Metadata = { title: 'Teams' }

export default async function TeamsAdmin() {
  await requirePermission('teams.manage')
  const teams = await listAllTeams()
  return (
    <>
      <PageHeader title="Teams" description="Create teams, then add members and coordinators on each team’s page." />
      <div className="grid gap-8 lg:grid-cols-[1fr_22rem]">
        {teams.length ? (
          <Table>
            <thead><tr><Th>Team</Th><Th>Coordinators</Th><Th>Members</Th><Th>Status</Th></tr></thead>
            <tbody>
              {teams.map((t) => (
                <tr key={t.id} className="hover:bg-sunken/40">
                  <Td><Link href={`/admin/teams/${t.id}`} className="font-medium hover:text-accent">{t.name}</Link><span className="block text-xs text-muted">/teams/{t.slug}</span></Td>
                  <Td className="text-muted">{t.coordinators?.join(', ') || 'None yet'}</Td>
                  <Td className="tabular">{t.member_count}</Td>
                  <Td><StatusBadge value={t.is_active ? 'active' : 'archived'} /></Td>
                </tr>
              ))}
            </tbody>
          </Table>
        ) : <EmptyState title="No teams yet">Create the first team with the form.</EmptyState>}
        <Panel title="New team">
          <ActionForm action={createTeam} submitLabel="Create team" pendingLabel="Creating…">
            <Field name="name" label="Name" required />
            <Field name="slug" label="Web address" placeholder="machine-learning" hint="Lowercase letters, numbers and hyphens." required />
            <Field name="focus_area" label="Focus area" placeholder="Machine learning" />
            <Field name="summary" label="One-line summary" />
            <Field name="description" label="Description" as="textarea" rows={4} />
            <Checkbox name="is_active" label="Active and publicly listed" defaultChecked />
          </ActionForm>
        </Panel>
      </div>
    </>
  )
}
