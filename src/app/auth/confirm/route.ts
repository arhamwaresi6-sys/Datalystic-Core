import type { EmailOtpType } from '@supabase/supabase-js'
import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'

/**
 * Landing point for every Supabase email link (sign-up confirmation,
 * password recovery, email change). Supports both the PKCE `code` flow and
 * the `token_hash` template flow.
 */
export async function GET(request: NextRequest) {
  const url = request.nextUrl
  const rawNext = url.searchParams.get('next') ?? '/portal'
  const next = rawNext.startsWith('/') && !rawNext.startsWith('//') ? rawNext : '/portal'
  const code = url.searchParams.get('code')
  const tokenHash = url.searchParams.get('token_hash')
  const type = url.searchParams.get('type') as EmailOtpType | null

  const supabase = await createClient()
  let ok = false
  if (code) {
    ok = !(await supabase.auth.exchangeCodeForSession(code)).error
  } else if (tokenHash && type) {
    ok = !(await supabase.auth.verifyOtp({ type, token_hash: tokenHash })).error
  }

  const dest = url.clone()
  dest.search = ''
  if (ok) {
    dest.pathname = next
  } else {
    dest.pathname = '/login'
    dest.searchParams.set('m', 'link_invalid')
  }
  return NextResponse.redirect(dest)
}
