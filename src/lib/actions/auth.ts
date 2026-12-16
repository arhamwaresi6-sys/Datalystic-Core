'use server'

import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { emailSchema, loginSchema, registerSchema, resetSchema } from '@/lib/validation'
import { fail, invalid, ok, str, type ActionState } from './result'

async function origin() {
  const h = await headers()
  return process.env.NEXT_PUBLIC_SITE_URL ?? `${h.get('x-forwarded-proto') ?? 'https'}://${h.get('host')}`
}

/** Only allow same-site relative redirects after sign-in. */
function safeNext(v: string) {
  return v.startsWith('/') && !v.startsWith('//') ? v : '/portal'
}

export async function signIn(_: ActionState, form: FormData): Promise<ActionState> {
  const parsed = loginSchema.safeParse(Object.fromEntries(form))
  if (!parsed.success) return invalid(parsed.error)
  const supabase = await createClient()
  const { error } = await supabase.auth.signInWithPassword(parsed.data)
  if (error) {
    if (error.code === 'email_not_confirmed') return fail('Confirm your email first — check your inbox for the verification link.')
    return fail('That email and password do not match an account.')
  }
  redirect(safeNext(str(form, 'next')))
}

export async function signUp(_: ActionState, form: FormData): Promise<ActionState> {
  const parsed = registerSchema.safeParse(Object.fromEntries(form))
  if (!parsed.success) return invalid(parsed.error)
  const supabase = await createClient()
  const { error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { full_name: parsed.data.full_name },
      emailRedirectTo: `${await origin()}/auth/confirm?next=/portal/application`,
    },
  })
  if (error) {
    if (error.code === 'weak_password') return fail('Choose a stronger password.', { password: error.message })
    if (error.status === 429) return fail('Too many attempts. Wait a few minutes and try again.')
    return fail(error.message)
  }
  redirect(`/verify-email?email=${encodeURIComponent(parsed.data.email)}`)
}

export async function requestPasswordReset(_: ActionState, form: FormData): Promise<ActionState> {
  const email = emailSchema.safeParse(str(form, 'email'))
  if (!email.success) return fail('Enter a valid email address.', { email: 'Enter a valid email address' })
  const supabase = await createClient()
  await supabase.auth.resetPasswordForEmail(email.data, { redirectTo: `${await origin()}/auth/confirm?next=/reset-password` })
  // same response whether or not the account exists
  return ok('If that email has an account, a reset link is on its way.')
}

export async function updatePassword(_: ActionState, form: FormData): Promise<ActionState> {
  const parsed = resetSchema.safeParse(Object.fromEntries(form))
  if (!parsed.success) return invalid(parsed.error)
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return fail('Your reset link has expired. Request a new one.')
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password })
  if (error) return fail(error.code === 'same_password' ? 'Choose a password you have not used before.' : error.message)
  return ok('Password updated.')
}

export async function resendVerification(_: ActionState, form: FormData): Promise<ActionState> {
  const email = emailSchema.safeParse(str(form, 'email'))
  if (!email.success) return fail('Enter a valid email address.')
  const supabase = await createClient()
  const { error } = await supabase.auth.resend({ type: 'signup', email: email.data, options: { emailRedirectTo: `${await origin()}/auth/confirm?next=/portal/application` } })
  if (error) return fail(error.status === 429 ? 'Please wait a minute before requesting another email.' : error.message)
  return ok('Verification email sent.')
}

export async function changeEmail(_: ActionState, form: FormData): Promise<ActionState> {
  const email = emailSchema.safeParse(str(form, 'email'))
  if (!email.success) return fail('Enter a valid email address.', { email: 'Enter a valid email address' })
  const supabase = await createClient()
  const { error } = await supabase.auth.updateUser({ email: email.data }, { emailRedirectTo: `${await origin()}/auth/confirm?next=/portal/settings` })
  if (error) return fail(error.message)
  return ok('Check both inboxes to confirm the change.')
}

export async function signOut() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect('/')
}
