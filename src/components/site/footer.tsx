import Link from 'next/link'
import { publicNav, site } from '@/content/site'
import { Logo } from './logo'

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-line">
      <div className="container grid gap-10 py-14 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div className="max-w-xs space-y-3">
          <Logo />
          <p className="text-sm text-muted">{site.tagline}</p>
        </div>
        {publicNav.filter((g) => g.items).map((g) => (
          <div key={g.label}>
            <h2 className="text-sm font-semibold">{g.label}</h2>
            <ul className="mt-3 space-y-2 text-sm text-muted">
              {g.items!.map((i) => (
                <li key={i.href}><Link href={i.href} className="hover:text-ink">{i.label}</Link></li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="container flex flex-col gap-2 border-t border-line py-6 text-sm text-muted sm:flex-row sm:justify-between">
        <p>© {new Date().getFullYear()} {site.name}</p>
        <p className="flex gap-5">
          <Link href="/activities" className="hover:text-ink">Activities</Link>
          <Link href="/join" className="hover:text-ink">Join</Link>
          <Link href="/contact" className="hover:text-ink">Contact</Link>
          <Link href="/login" className="hover:text-ink">Member sign in</Link>
        </p>
      </div>
    </footer>
  )
}
