import type { Metadata } from 'next'
import { ActionForm, Field } from '@/components/ui/form'
import { PageHeader, Panel } from '@/components/ui/display'
import { changeEmail, updatePassword } from '@/lib/actions/auth'
import { requireViewer } from '@/lib/auth'

export const metadata: Metadata = { title: 'Account settings' }

export default async function SettingsPage() {
  const viewer = await requireViewer()
  return (
    <>
      <PageHeader title="Account settings" description="Sign-in details for your account." />
      <div className="grid max-w-3xl gap-6">
        <Panel title="Email address" description={`Currently ${viewer.email}. We’ll send a confirmation link to the new address.`}>
          <ActionForm action={changeEmail} submitLabel="Change email" pendingLabel="Sending…">
            <Field name="email" label="New email" type="email" autoComplete="email" required />
          </ActionForm>
        </Panel>
        <Panel title="Password">
          <ActionForm action={updatePassword} submitLabel="Update password" pendingLabel="Updating…" resetOnSuccess>
            <Field name="password" label="New password" type="password" autoComplete="new-password" hint="At least 10 characters, with a letter and a number." required />
            <Field name="confirm" label="Confirm new password" type="password" autoComplete="new-password" required />
          </ActionForm>
        </Panel>
        <Panel title="Sign out" description="End your session on this device.">
          <form action="/auth/signout" method="post"><button className="text-sm text-danger hover:underline">Sign out of this device</button></form>
        </Panel>
      </div>
    </>
  )
}
