import type { ZodError } from 'zod'

export type ActionState = {
  status: 'idle' | 'success' | 'error'
  message?: string
  fieldErrors?: Record<string, string>
  /** bumps on every success so forms can reset */
  stamp?: number
}

export const idle: ActionState = { status: 'idle' }

export function ok(message: string): ActionState {
  return { status: 'success', message, stamp: Date.now() }
}

export function fail(message: string, fieldErrors?: Record<string, string>): ActionState {
  return { status: 'error', message, fieldErrors }
}

export function invalid(error: ZodError): ActionState {
  const fieldErrors: Record<string, string> = {}
  for (const issue of error.issues) {
    const key = issue.path.join('.')
    if (key && !fieldErrors[key]) fieldErrors[key] = issue.message
  }
  return fail('Check the highlighted fields.', fieldErrors)
}

type DbError = { code?: string; message: string; details?: string | null }

/** Turn PostgREST / Postgres errors into messages a member can act on. */
export function fromDb(error: DbError, unique?: Record<string, string>): ActionState {
  switch (error.code) {
    case '23505': {
      const hit = unique && Object.entries(unique).find(([k]) => error.message.includes(k) || error.details?.includes(k))
      return fail(hit ? hit[1] : 'That value is already in use.')
    }
    case '23514':
      return fail('One of the values is outside what is allowed. Check lengths and formats.')
    case '23503':
      return fail('A linked record no longer exists. Refresh the page and try again.')
    case '42501':
      return fail('You do not have permission to do that.')
    case '28000':
      return fail('Your session expired. Sign in again.')
    case 'PGRST116':
      return fail('That record was not found or is not visible to you.')
    case 'P0001':
      // raised by our own workflow functions: already written for people
      return fail(error.message.replace(/^Permission denied:.*/, 'You do not have permission to do that.'))
    default:
      console.error('[db]', error)
      return fail('Something went wrong saving your change. Try again in a moment.')
  }
}

export function str(form: FormData, key: string): string {
  const v = form.get(key)
  return typeof v === 'string' ? v.trim() : ''
}
