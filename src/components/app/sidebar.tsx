'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef } from 'react'
import { cn } from '@/components/ui/cn'
import type { AppNavSection } from '@/lib/nav'

function isCurrent(pathname: string, href: string, exact: boolean) {
  return exact ? pathname === href : pathname === href || pathname.startsWith(href + '/')
}

function NavList({ sections, root }: { sections: AppNavSection[]; root: string }) {
  const pathname = usePathname()
  return (
    <nav aria-label="Workspace" className="space-y-6">
      {sections.map((s, i) => (
        <div key={s.label ?? i}>
          {s.label && <p className="mb-1.5 px-3 text-xs font-medium text-muted">{s.label}</p>}
          <ul className="space-y-0.5">
            {s.items.map((item) => {
              const current = isCurrent(pathname, item.href, item.href === root)
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={current ? 'page' : undefined}
                    className={cn(
                      'flex items-center justify-between rounded-control px-3 py-2 text-[0.95rem] transition-colors',
                      current ? 'bg-accent-soft font-medium text-accent' : 'text-muted hover:bg-sunken hover:text-ink',
                    )}
                  >
                    {item.label}
                    {!!item.badge && <span className="tabular rounded-full bg-accent px-1.5 text-xs font-semibold text-accent-ink">{item.badge}</span>}
                  </Link>
                </li>
              )
            })}
          </ul>
        </div>
      ))}
    </nav>
  )
}

export function Sidebar({ sections, root }: { sections: AppNavSection[]; root: string }) {
  return <aside className="sticky top-16 hidden h-[calc(100dvh-4rem)] w-60 shrink-0 overflow-y-auto border-r border-line px-3 py-6 lg:block"><NavList sections={sections} root={root} /></aside>
}

export function MobileNav({ sections, root }: { sections: AppNavSection[]; root: string }) {
  const ref = useRef<HTMLDetailsElement>(null)
  const pathname = usePathname()
  useEffect(() => { if (ref.current) ref.current.open = false }, [pathname])
  return (
    <details ref={ref} className="border-b border-line lg:hidden">
      <summary className="container flex cursor-pointer list-none items-center justify-between py-3 text-sm font-medium [&::-webkit-details-marker]:hidden">
        Menu <span aria-hidden>▾</span>
      </summary>
      <div className="container pb-4"><NavList sections={sections} root={root} /></div>
    </details>
  )
}
