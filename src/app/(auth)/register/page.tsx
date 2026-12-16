import type { Metadata } from 'next'
import Link from 'next/link'
import { ActionForm, Checkbox, Field } from '@/components/ui/form'
import { signUp } from '@/lib/actions/auth'

export const metadata: Metadata = { title: 'Create an account' }

export default function RegisterPage() {
  return (
    <>
      <h1 className="text-h2 font-semibold">Create an account</h1>
      <p className="mt-2 text-muted">After confirming your email you’ll apply for membership. Already registered? <Link href="/login" className="link">Sign in</Link></p>
      <div className="mt-8">
        <ActionForm action={signUp} submitLabel="Create account" pendingLabel="Creating account…">
          <Field name="full_name" label="Full name" autoComplete="name" required />
          <Field name="email" label="Email" type="email" autoComplete="email" required />
          <Field name="password" label="Password" type="password" autoComplete="new-password" hint="At least 10 characters, with a letter and a number." required />
          <Field name="confirm" label="Confirm password" type="password" autoComplete="new-password" required />
          <Checkbox name="terms" label="I agree to follow the community code of conduct" hint="Published on our governance page." />
        </ActionForm>
      </div>
    </>
  )
}
