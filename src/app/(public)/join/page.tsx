import type { Metadata } from 'next'
import Link from 'next/link'
import { PageIntro } from '@/components/site/lists'
import { ButtonLink } from '@/components/ui/button'
import { site } from '@/content/site'
import { getViewer } from '@/lib/auth'

export const metadata: Metadata = { title: 'Join the community' }

export default async function JoinPage() {
  const viewer = await getViewer()
  return (
    <div className="container">
      <PageIntro title="Join Datalystic Core">
        Membership is open to students, practitioners and researchers who want to do data science properly and help others do the same.
      </PageIntro>
      <div className="grid gap-14 py-14 lg:grid-cols-[1fr_22rem]">
        <ol className="space-y-10">
          {site.process.map((s, i) => (
            <li key={s.title} className="grid grid-cols-[3rem_1fr] gap-4">
              <span className="tabular flex size-10 items-center justify-center rounded-full border border-line text-sm font-semibold" aria-hidden>{i + 1}</span>
              <div>
                <h2 className="text-h3 font-semibold">{s.title}</h2>
                <p className="mt-1 max-w-measure text-muted">{s.body}</p>
              </div>
            </li>
          ))}
        </ol>
        <aside className="h-fit rounded-panel border border-line bg-surface p-6">
          {viewer ? (
            viewer.isActive ? (
              <>
                <p className="font-semibold">You are already a member.</p>
                <ButtonLink href="/portal" className="mt-4 w-full">Open your portal</ButtonLink>
              </>
            ) : (
              <>
                <p className="font-semibold">You are signed in.</p>
                <p className="mt-1 text-sm text-muted">Continue with your membership application.</p>
                <ButtonLink href="/portal/application" className="mt-4 w-full">Continue application</ButtonLink>
              </>
            )
          ) : (
            <>
              <p className="font-semibold">Start with an account</p>
              <p className="mt-1 text-sm text-muted">It takes a minute. You will apply for membership straight after confirming your email.</p>
              <ButtonLink href="/register" className="mt-5 w-full">Create an account</ButtonLink>
              <p className="mt-4 text-center text-sm text-muted">Already registered? <Link href="/login?next=/portal/application" className="link">Sign in</Link></p>
            </>
          )}
          <p className="mt-6 border-t border-line pt-5 text-sm text-muted">By joining you agree to follow our <Link href="/governance" className="link">code of conduct</Link>.</p>
        </aside>
      </div>
    </div>
  )
}
