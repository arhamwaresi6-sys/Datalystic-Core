import type { Metadata } from 'next'
import Link from 'next/link'
import { ActionForm, Field, Hidden } from '@/components/ui/form'
import { Notice } from '@/components/ui/display'
import { signIn } from '@/lib/actions/auth'

export const metadata: Metadata = { title: 'Sign in' }

const MESSAGES: Record<string, string> = {
  verified: 'Email confirmed. Sign in to continue.',
  link_invalid: 'That link has expired or was already used. Request a new one.',
  password_updated: 'Password updated. Sign in with your new password.',
}

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; m?: string }> }) {
  const { next = '/portal', m } = await searchParams
  return (
    <>
      <h1 className="text-h2 font-semibold">Sign in</h1>
      <p className="mt-2 text-muted">Welcome back. New here? <Link href="/register" className="link">Create an account</Link></p>
      {m && MESSAGES[m] && <div className="mt-6"><Notice tone={m === 'link_invalid' ? 'warn' : 'signal'}>{MESSAGES[m]}</Notice></div>}
      <div className="mt-8">
        <ActionForm action={signIn} submitLabel="Sign in" pendingLabel="Signing in…">
          <Hidden name="next" value={next} />
          <Field name="email" label="Email" type="email" autoComplete="email" required />
          <Field name="password" label="Password" type="password" autoComplete="current-password" required />
        </ActionForm>
      </div>
      <p className="mt-6 text-sm"><Link href="/forgot-password" className="link">Forgot your password?</Link></p>
    </>
  )
}
