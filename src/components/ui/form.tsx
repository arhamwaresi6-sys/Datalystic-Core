'use client'

import { createContext, useActionState, useContext, useEffect, useId, useRef, type ReactNode } from 'react'
import { useFormStatus } from 'react-dom'
import { buttonClass } from './button'
import { cn } from './cn'
import type { ActionState } from '@/lib/actions/result'

type Action = (prev: ActionState, form: FormData) => Promise<ActionState>
const FormState = createContext<ActionState>({ status: 'idle' })

/**
 * Wraps a server action with validation feedback, a pending state and an
 * accessible status message. Fields read their errors from context.
 */
export function ActionForm({
  action,
  children,
  submitLabel,
  pendingLabel = 'Saving…',
  variant = 'primary',
  resetOnSuccess = false,
  confirm,
  inline = false,
  className,
}: {
  action: Action
  children?: ReactNode
  submitLabel: string
  pendingLabel?: string
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost'
  resetOnSuccess?: boolean
  confirm?: string
  inline?: boolean
  className?: string
}) {
  const [state, formAction] = useActionState(action, { status: 'idle' } as ActionState)
  const ref = useRef<HTMLFormElement>(null)

  useEffect(() => {
    if (resetOnSuccess && state.status === 'success') ref.current?.reset()
  }, [state.stamp, state.status, resetOnSuccess])

  return (
    <FormState.Provider value={state}>
      <form
        ref={ref}
        action={formAction}
        noValidate
        onSubmit={(e) => {
          if (confirm && !window.confirm(confirm)) e.preventDefault()
        }}
        className={cn(inline ? 'inline-flex flex-wrap items-center gap-2' : 'space-y-5', className)}
      >
        {children}
        <div className={cn('flex flex-wrap items-center gap-3', !inline && 'pt-1')}>
          <SubmitButton label={submitLabel} pendingLabel={pendingLabel} variant={variant} size={inline ? 'sm' : 'md'} />
          <FormMessage />
        </div>
      </form>
    </FormState.Provider>
  )
}

function SubmitButton({ label, pendingLabel, variant, size }: { label: string; pendingLabel: string; variant: 'primary' | 'secondary' | 'danger' | 'ghost'; size: 'sm' | 'md' }) {
  const { pending } = useFormStatus()
  return (
    <button type="submit" disabled={pending} aria-busy={pending} className={buttonClass(variant, size)}>
      {pending && <span className="size-3.5 animate-spin rounded-full border-2 border-current border-r-transparent" aria-hidden />}
      {pending ? pendingLabel : label}
    </button>
  )
}

function FormMessage() {
  const state = useContext(FormState)
  const { pending } = useFormStatus()
  if (pending || state.status === 'idle' || !state.message) return <span role="status" aria-live="polite" />
  return (
    <p role="status" aria-live="polite" className={cn('text-sm', state.status === 'error' ? 'text-danger' : 'text-signal')}>
      {state.message}
    </p>
  )
}

type FieldProps = {
  name: string
  label: string
  hint?: string
  as?: 'input' | 'textarea' | 'select'
  type?: string
  defaultValue?: string | number | null
  placeholder?: string
  required?: boolean
  rows?: number
  options?: { value: string; label: string }[]
  autoComplete?: string
  min?: number
  max?: number
  accept?: string
  className?: string
}

export function Field({ name, label, hint, as = 'input', type = 'text', defaultValue, options, className, rows = 4, ...rest }: FieldProps) {
  const id = useId()
  const state = useContext(FormState)
  const error = state.fieldErrors?.[name]
  const describedBy = [hint && `${id}-hint`, error && `${id}-err`].filter(Boolean).join(' ') || undefined
  const common = {
    id,
    name,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': describedBy,
    className: cn('field-input', as === 'textarea' && 'leading-relaxed'),
    ...rest,
  }
  return (
    <div className={cn('space-y-1.5', className)}>
      <label htmlFor={id} className="block text-sm font-medium">
        {label}
        {rest.required && <span className="text-muted"> (required)</span>}
      </label>
      {as === 'textarea' ? (
        <textarea rows={rows} defaultValue={defaultValue ?? ''} {...common} />
      ) : as === 'select' ? (
        <select defaultValue={defaultValue ?? ''} {...common}>
          {options?.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      ) : (
        <input type={type} defaultValue={type === 'file' ? undefined : (defaultValue ?? '')} {...common} />
      )}
      {hint && <p id={`${id}-hint`} className="text-sm text-muted">{hint}</p>}
      {error && <p id={`${id}-err`} className="text-sm text-danger">{error}</p>}
    </div>
  )
}

export function Checkbox({ name, label, hint, defaultChecked }: { name: string; label: string; hint?: string; defaultChecked?: boolean }) {
  const id = useId()
  const state = useContext(FormState)
  const error = state.fieldErrors?.[name]
  return (
    <div className="flex gap-3">
      <input id={id} type="checkbox" name={name} defaultChecked={defaultChecked} className="mt-1 size-4 accent-[rgb(var(--accent))]" aria-invalid={error ? true : undefined} />
      <div>
        <label htmlFor={id} className="text-sm font-medium">{label}</label>
        {hint && <p className="text-sm text-muted">{hint}</p>}
        {error && <p className="text-sm text-danger">{error}</p>}
      </div>
    </div>
  )
}

export function Hidden({ name, value }: { name: string; value: string }) {
  return <input type="hidden" name={name} value={value} />
}
