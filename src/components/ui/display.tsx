import type { ReactNode } from 'react'
import { cn } from './cn'
import { initials } from '@/lib/format'

type Tone = 'neutral' | 'accent' | 'signal' | 'warn' | 'danger'
const tones: Record<Tone, string> = {
  neutral: 'bg-sunken text-muted',
  accent: 'bg-accent-soft text-accent',
  signal: 'bg-signal/10 text-signal',
  warn: 'bg-warn/10 text-warn',
  danger: 'bg-danger/10 text-danger',
}

export function Badge({ tone = 'neutral', children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return <span className={cn('inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium', tones[tone], className)}>{children}</span>
}

const STATUS_TONE: Record<string, Tone> = {
  active: 'signal', approved: 'signal', completed: 'signal', published: 'signal', present: 'signal',
  pending: 'warn', submitted: 'warn', waitlisted: 'warn', in_progress: 'accent', planned: 'accent', assigned: 'accent', new: 'accent',
  changes_requested: 'warn', rejected: 'danger', suspended: 'danger', cancelled: 'neutral', archived: 'neutral', draft: 'neutral',
  alumni: 'neutral', open: 'accent', read: 'neutral', critical: 'danger', high: 'warn', medium: 'accent', low: 'neutral',
}

export function StatusBadge({ value }: { value: string }) {
  return <Badge tone={STATUS_TONE[value] ?? 'neutral'}>{value.replace(/_/g, ' ')}</Badge>
}

export function PageHeader({ title, description, actions }: { title: string; description?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="mb-8 flex flex-col gap-4 border-b border-line pb-6 md:flex-row md:items-end md:justify-between">
      <div className="max-w-measure">
        <h1 className="text-h2 font-semibold">{title}</h1>
        {description && <p className="mt-2 text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  )
}

export function Panel({ title, description, children, className, actions }: { title?: string; description?: string; children: ReactNode; className?: string; actions?: ReactNode }) {
  return (
    <section className={cn('rounded-panel border border-line bg-surface', className)}>
      {title && (
        <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
          <div>
            <h2 className="font-semibold">{title}</h2>
            {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
          </div>
          {actions}
        </div>
      )}
      <div className="p-5">{children}</div>
    </section>
  )
}

export function EmptyState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="rounded-panel border border-dashed border-line px-6 py-12 text-center">
      <svg viewBox="0 0 48 48" className="mx-auto mb-4 size-10 text-line" aria-hidden>
        {[[10, 30], [18, 22], [24, 34], [32, 16], [38, 26]].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="3" fill="currentColor" />
        ))}
      </svg>
      <p className="font-medium">{title}</p>
      {children && <div className="mx-auto mt-1 max-w-md text-sm text-muted">{children}</div>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export function Avatar({ name, src, size = 40 }: { name: string; src?: string | null; size?: number }) {
  return src ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" width={size} height={size} className="shrink-0 rounded-full object-cover" style={{ width: size, height: size }} />
  ) : (
    <span
      aria-hidden
      className="inline-flex shrink-0 items-center justify-center rounded-full bg-accent-soft font-semibold text-accent"
      style={{ width: size, height: size, fontSize: size * 0.36 }}
    >
      {initials(name)}
    </span>
  )
}

export function Table({ children }: { children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-panel border border-line bg-surface">
      <table className="w-full min-w-[640px] text-left text-sm">{children}</table>
    </div>
  )
}
export const Th = ({ children, className }: { children?: ReactNode; className?: string }) => (
  <th scope="col" className={cn('border-b border-line bg-sunken/50 px-4 py-2.5 font-medium text-muted', className)}>{children}</th>
)
export const Td = ({ children, className }: { children?: ReactNode; className?: string }) => (
  <td className={cn('border-b border-line px-4 py-3 align-top last-of-type:text-right', className)}>{children}</td>
)

export function Stat({ label, value, href }: { label: string; value: number | string; href?: string }) {
  const body = (
    <>
      <span className="tabular block text-3xl font-semibold tracking-tight">{value}</span>
      <span className="mt-1 block text-sm text-muted">{label}</span>
    </>
  )
  return href ? (
    <a href={href} className="block rounded-panel border border-line bg-surface p-5 transition-colors hover:border-accent/50">{body}</a>
  ) : (
    <div className="rounded-panel border border-line bg-surface p-5">{body}</div>
  )
}

export function Notice({ tone = 'accent', children }: { tone?: 'accent' | 'warn' | 'danger' | 'signal'; children: ReactNode }) {
  const map = { accent: 'border-accent/30 bg-accent-soft', warn: 'border-warn/30 bg-warn/10', danger: 'border-danger/30 bg-danger/10', signal: 'border-signal/30 bg-signal/10' }
  return <div className={cn('rounded-panel border px-4 py-3 text-sm', map[tone])}>{children}</div>
}
