import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { ActionForm, Field } from '@/components/ui/form'
import { updatePassword } from '@/lib/actions/auth'
import { getViewer } from '@/lib/auth'

export const metadata: Metadata = { title: 'Choose a new password' }

export default async function ResetPasswordPage() {
  // The reset link signs the user in via /auth/confirm before landing here.
  if (!(await getViewer())) redirect('/login?m=link_invalid')
  return (
    <>
      <h1 className="text-h2 font-semibold">Choose a new password</h1>
      <div className="mt-8">
        <ActionForm action={updatePassword} submitLabel="Update password" pendingLabel="Updating…">
          <Field name="password" label="New password" type="password" autoComplete="new-password" hint="At least 10 characters, with a letter and a number." required />
          <Field name="confirm" label="Confirm new password" type="password" autoComplete="new-password" required />
        </ActionForm>
      </div>
    </>
  )
}
