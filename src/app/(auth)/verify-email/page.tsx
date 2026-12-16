import type { Metadata } from 'next'
import { ActionForm, Hidden } from '@/components/ui/form'
import { resendVerification } from '@/lib/actions/auth'

export const metadata: Metadata = { title: 'Confirm your email' }

export default async function VerifyEmailPage({ searchParams }: { searchParams: Promise<{ email?: string }> }) {
  const { email = '' } = await searchParams
  return (
    <>
      <h1 className="text-h2 font-semibold">Check your inbox</h1>
      <p className="mt-3 text-muted">
        We sent a confirmation link to {email ? <strong className="font-medium text-ink">{email}</strong> : 'your email address'}. Open it to activate your account, then you can apply for membership.
      </p>
      <p className="mt-6 text-sm text-muted">Nothing arrived after a few minutes? Check spam, or send it again.</p>
      {email && (
        <div className="mt-4">
          <ActionForm action={resendVerification} submitLabel="Resend confirmation email" pendingLabel="Sending…" variant="secondary">
            <Hidden name="email" value={email} />
          </ActionForm>
        </div>
      )}
    </>
  )
}
