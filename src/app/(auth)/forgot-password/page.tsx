import type { Metadata } from 'next'
import Link from 'next/link'
import { ActionForm, Field } from '@/components/ui/form'
import { requestPasswordReset } from '@/lib/actions/auth'

export const metadata: Metadata = { title: 'Reset your password' }

export default function ForgotPasswordPage() {
  return (
    <>
      <h1 className="text-h2 font-semibold">Reset your password</h1>
      <p className="mt-2 text-muted">Enter your account email and we’ll send you a reset link.</p>
      <div className="mt-8">
        <ActionForm action={requestPasswordReset} submitLabel="Send reset link" pendingLabel="Sending…">
          <Field name="email" label="Email" type="email" autoComplete="email" required />
        </ActionForm>
      </div>
      <p className="mt-6 text-sm"><Link href="/login" className="link">Back to sign in</Link></p>
    </>
  )
}
