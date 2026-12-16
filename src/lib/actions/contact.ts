'use server'

import { createClient } from '@/lib/supabase/server'
import { contactSchema } from '@/lib/validation'
import { fromDb, invalid, ok, type ActionState } from './result'

export async function sendContactMessage(_: ActionState, form: FormData): Promise<ActionState> {
  const parsed = contactSchema.safeParse(Object.fromEntries(form))
  if (!parsed.success) return invalid(parsed.error)
  if (parsed.data.website) return ok('Thanks — your message has been sent.') // honeypot: silently drop

  const { website: _hp, ...message } = parsed.data
  const supabase = await createClient()
  const { error } = await supabase.from('contact_messages').insert(message)
  if (error) return fromDb(error)
  return ok('Thanks — your message has been sent. We reply within a few days.')
}
