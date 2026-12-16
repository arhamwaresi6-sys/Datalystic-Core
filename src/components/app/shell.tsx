import Link from 'next/link'
import type { ReactNode } from 'react'
import { Logo } from '@/components/site/logo'
import { ThemeToggle } from '@/components/site/theme-toggle'
import { Avatar } from '@/components/ui/display'
import { cn } from '@/components/ui/cn'
import { isStaff, type Viewer } from '@/lib/auth'
import { storageUrl } from '@/lib/format'
import type { AppNavSection } from '@/lib/nav'
import { MobileNav, Sidebar } from './sidebar'

export function AppShell({ viewer, area, sections, unread, children }: { viewer: Viewer; area: 'portal' | 'admin'; sections: AppNavSection[]; unread: number; children: ReactNode }) {
  const staff = isStaff(viewer)
  const root = area === 'portal' ? '/portal' : '/admin'
  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-40 border-b border-line bg-paper/95 backdrop-blur">
        <div className="flex h-16 items-center gap-4 px-5">
          <Logo href={root} />
          {staff && (
            <div className="ml-2 hidden rounded-control border border-line p-0.5 text-sm sm:flex" role="group" aria-label="Workspace">
              {(['portal', 'admin'] as const).map((a) => (
                <Link key={a} href={`/${a}`} aria-current={area === a ? 'page' : undefined}
                  className={cn('rounded-[4px] px-3 py-1', area === a ? 'bg-ink text-paper' : 'text-muted hover:text-ink')}>
                  {a === 'portal' ? 'Member portal' : 'Administration'}
                </Link>
              ))}
            </div>
          )}
          <div className="ml-auto flex items-center gap-1">
            <Link href="/" className="hidden rounded-control px-3 py-2 text-sm text-muted hover:text-ink md:block">Website</Link>
            <Link href="/portal/notifications" className="relative inline-flex size-9 items-center justify-center rounded-control text-muted hover:bg-sunken hover:text-ink" aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`}>
              <svg viewBox="0 0 20 20" className="size-[18px]" aria-hidden><path d="M5 8a5 5 0 0 1 10 0v4l1.5 2.5h-13L5 12Zm3 8.5h4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" /></svg>
              {unread > 0 && <span className="absolute right-1.5 top-1.5 size-2 rounded-full bg-accent" />}
            </Link>
            <ThemeToggle />
            <details className="relative">
              <summary className="ml-1 flex cursor-pointer list-none items-center rounded-full [&::-webkit-details-marker]:hidden" aria-label="Account menu">
                <Avatar name={viewer.profile.full_name || viewer.email} src={storageUrl('avatars', viewer.profile.avatar_path)} size={32} />
              </summary>
              <div className="absolute right-0 mt-2 w-60 rounded-panel border border-line bg-surface p-2 shadow-[0_12px_32px_-12px_rgb(var(--ink)/0.3)]">
                <div className="border-b border-line px-3 pb-3 pt-1">
                  <p className="truncate font-medium">{viewer.profile.full_name || 'Your account'}</p>
                  <p className="truncate text-sm text-muted">{viewer.email}</p>
                </div>
                <Link href="/portal/profile" className="mt-1 block rounded-control px-3 py-2 text-sm hover:bg-sunken">Profile</Link>
                <Link href="/portal/settings" className="block rounded-control px-3 py-2 text-sm hover:bg-sunken">Account settings</Link>
                {staff && <Link href={area === 'portal' ? '/admin' : '/portal'} className="block rounded-control px-3 py-2 text-sm hover:bg-sunken sm:hidden">{area === 'portal' ? 'Administration' : 'Member portal'}</Link>}
                <form action="/auth/signout" method="post">
                  <button className="block w-full rounded-control px-3 py-2 text-left text-sm text-danger hover:bg-sunken">Sign out</button>
                </form>
              </div>
            </details>
          </div>
        </div>
      </header>
      <MobileNav sections={sections} root={root} />
      <div className="flex">
        <Sidebar sections={sections} root={root} />
        <main id="main" className="min-w-0 flex-1 px-5 py-8 md:px-10 md:py-10">
          <div className="mx-auto max-w-6xl">{children}</div>
        </main>
      </div>
    </div>
  )
}
