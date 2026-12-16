import Link from 'next/link'

/** Wordmark: a centroid with three assigned points — the "core" of a cluster. */
export function Logo({ href = '/' }: { href?: string }) {
  return (
    <Link href={href} className="group inline-flex items-center gap-2.5 font-semibold tracking-tight" aria-label="Datalystic Core home">
      <svg viewBox="0 0 28 28" className="size-7" aria-hidden>
        <circle cx="14" cy="14" r="4.5" className="fill-accent" />
        <circle cx="5" cy="8" r="2" className="fill-ink" />
        <circle cx="23" cy="9" r="2" className="fill-ink" />
        <circle cx="12" cy="24" r="2" className="fill-ink" />
        <path d="M5 8 14 14M23 9 14 14M12 24 14 14" className="stroke-ink/25" strokeWidth="1" />
      </svg>
      <span className="text-[1.05rem]">Datalystic<span className="font-normal text-muted"> Core</span></span>
    </Link>
  )
}
