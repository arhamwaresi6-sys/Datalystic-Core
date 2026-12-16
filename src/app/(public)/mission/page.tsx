import type { Metadata } from 'next'
import { PageIntro } from '@/components/site/lists'
import { ButtonLink } from '@/components/ui/button'
import { site } from '@/content/site'

export const metadata: Metadata = { title: 'Mission & Vision' }

export default function MissionPage() {
  return (
    <div className="container">
      <PageIntro title="Mission & vision" />
      <div className="divide-y divide-line">
        <section className="grid gap-6 py-14 md:grid-cols-[14rem_1fr]">
          <h2 className="text-h3 font-semibold text-muted">Mission</h2>
          <p className="max-w-3xl font-serif text-[clamp(1.5rem,2.6vw,2.1rem)] leading-snug">{site.mission}</p>
        </section>
        <section className="grid gap-6 py-14 md:grid-cols-[14rem_1fr]">
          <h2 className="text-h3 font-semibold text-muted">Vision</h2>
          <p className="max-w-3xl font-serif text-[clamp(1.5rem,2.6vw,2.1rem)] leading-snug">{site.vision}</p>
        </section>
        <section className="grid gap-6 py-14 md:grid-cols-[14rem_1fr]">
          <h2 className="text-h3 font-semibold text-muted">Principles</h2>
          <ul className="grid max-w-3xl gap-8 sm:grid-cols-2">
            {site.values.map((v) => (
              <li key={v.title}>
                <p className="font-semibold">{v.title}</p>
                <p className="mt-1 text-muted">{v.body}</p>
              </li>
            ))}
          </ul>
        </section>
      </div>
      <div className="flex flex-wrap gap-3 border-t border-line pt-10">
        <ButtonLink href="/join">Join the community</ButtonLink>
        <ButtonLink href="/governance" variant="secondary">Read our governance</ButtonLink>
      </div>
    </div>
  )
}
