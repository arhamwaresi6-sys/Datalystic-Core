import Link from 'next/link'
import { Logo } from '@/components/site/logo'
import { ThemeToggle } from '@/components/site/theme-toggle'

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="container flex h-16 items-center justify-between">
        <Logo />
        <ThemeToggle />
      </header>
      <main id="main" className="container flex flex-1 items-start justify-center py-10 md:py-16">
        <div className="w-full max-w-[26rem]">{children}</div>
      </main>
      <footer className="container py-6 text-center text-sm text-muted">
        <Link href="/" className="hover:text-ink">Back to the website</Link>
      </footer>
    </div>
  )
}
