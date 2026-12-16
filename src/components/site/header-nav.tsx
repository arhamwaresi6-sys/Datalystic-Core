'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef } from 'react'
import { publicNav } from '@/content/site'
import { buttonClass } from '@/components/ui/button'
import { cn } from '@/components/ui/cn'
import { Logo } from './logo'
import { ThemeToggle } from './theme-toggle'

export function HeaderNav({ signedIn }: { signedIn: boolean; name: string }) {
  const pathname = usePathname()
  const mobile = useRef<HTMLDetailsElement>(null)
  useEffect(() => { if (mobile.current) mobile.current.open = false }, [pathname])

  const isActive = (href: string, items?: { href: string }[]) =>
    [href, ...(items?.map((i) => i.href) ?? [])].some((h) => pathname === h || pathname.startsWith(h + '/'))

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-paper/90 backdrop-blur">
      <div className="container flex h-16 items-center gap-6">
        <Logo />

        <nav aria-label="Main" className="ml-4 hidden lg:block">
          <ul className="flex items-center gap-1">
            {publicNav.map((group) => (
              <li key={group.label} className="group relative">
                <Link
                  href={group.href}
                  aria-current={isActive(group.href, group.items) ? 'page' : undefined}
                  className={cn(
                    'inline-flex h-9 items-center rounded-control px-3 text-[0.95rem] text-muted transition-colors hover:text-ink',
                    'aria-[current=page]:text-ink aria-[current=page]:font-medium',
                  )}
                >
                  {group.label}
                </Link>
                {group.items && (
                  <div className="invisible absolute left-0 top-full pt-2 opacity-0 transition-opacity duration-150 group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
                    <ul className="w-72 rounded-panel border border-line bg-surface p-2 shadow-[0_12px_32px_-12px_rgb(var(--ink)/0.25)]">
                      {group.items.map((item) => (
                        <li key={item.href}>
                          <Link href={item.href} className="block rounded-control px-3 py-2.5 hover:bg-sunken">
                            <span className="block text-sm font-medium">{item.label}</span>
                            {item.description && <span className="block text-sm text-muted">{item.description}</span>}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <ThemeToggle />
          {signedIn ? (
            <Link href="/portal" className={buttonClass('secondary', 'sm', 'hidden sm:inline-flex')}>Open portal</Link>
          ) : (
            <>
              <Link href="/login" className={buttonClass('ghost', 'sm', 'hidden sm:inline-flex')}>Sign in</Link>
              <Link href="/join" className={buttonClass('primary', 'sm', 'hidden sm:inline-flex')}>Join the community</Link>
            </>
          )}

          <details ref={mobile} className="relative lg:hidden">
            <summary className="flex size-9 cursor-pointer list-none items-center justify-center rounded-control hover:bg-sunken [&::-webkit-details-marker]:hidden" aria-label="Menu">
              <svg viewBox="0 0 20 20" className="size-5" aria-hidden><path d="M3 6h14M3 10h14M3 14h14" stroke="currentColor" strokeWidth="1.5" /></svg>
            </summary>
            <div className="fixed inset-x-0 top-16 max-h-[calc(100dvh-4rem)] overflow-y-auto border-b border-line bg-paper px-5 pb-8 pt-4">
              <nav aria-label="Mobile">
                {publicNav.map((group) => (
                  <div key={group.label} className="border-b border-line py-3">
                    <Link href={group.href} className="block py-1.5 font-medium">{group.label}</Link>
                    {group.items?.filter((i) => i.href !== group.href).map((item) => (
                      <Link key={item.href} href={item.href} className="block py-1.5 pl-4 text-muted">{item.label}</Link>
                    ))}
                  </div>
                ))}
                <div className="flex gap-3 pt-5">
                  {signedIn ? (
                    <Link href="/portal" className={buttonClass('primary', 'md', 'flex-1')}>Open portal</Link>
                  ) : (
                    <>
                      <Link href="/login" className={buttonClass('secondary', 'md', 'flex-1')}>Sign in</Link>
                      <Link href="/join" className={buttonClass('primary', 'md', 'flex-1')}>Join</Link>
                    </>
                  )}
                </div>
              </nav>
            </div>
          </details>
        </div>
      </div>
    </header>
  )
}
