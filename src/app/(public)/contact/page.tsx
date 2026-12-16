import type { Metadata } from 'next'
import { PageIntro } from '@/components/site/lists'
import { ActionForm, Field } from '@/components/ui/form'
import { sendContactMessage } from '@/lib/actions/contact'
import { site } from '@/content/site'

export const metadata: Metadata = { title: 'Contact' }

export default function ContactPage() {
  return (
    <div className="container">
      <PageIntro title="Contact">Questions about membership, partnerships or an activity? Send us a message and the council will reply by email.</PageIntro>
      <div className="grid gap-14 py-14 lg:grid-cols-[1fr_20rem]">
        <div className="max-w-xl">
          <ActionForm action={sendContactMessage} submitLabel="Send message" pendingLabel="Sending…" resetOnSuccess>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field name="name" label="Your name" required autoComplete="name" />
              <Field name="email" label="Email" type="email" required autoComplete="email" />
            </div>
            <Field name="subject" label="Subject" required />
            <Field name="message" label="Message" as="textarea" rows={7} required />
            {/* honeypot: hidden from people, filled by bots */}
            <div aria-hidden className="absolute left-[-9999px]"><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
          </ActionForm>
        </div>
        <aside className="space-y-2 text-sm">
          <h2 className="font-semibold">Email</h2>
          <p><a href={`mailto:${site.email}`} className="link">{site.email}</a></p>
          <p className="pt-4 text-muted">Messages are read by the Executive Council. We only use your email to reply.</p>
        </aside>
      </div>
    </div>
  )
}
