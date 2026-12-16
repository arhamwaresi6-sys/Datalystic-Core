import type { Metadata } from 'next'
import Link from 'next/link'
import { ActionForm, Checkbox, Field } from '@/components/ui/form'
import { Avatar, PageHeader, Panel } from '@/components/ui/display'
import { updateProfile, uploadAvatar } from '@/lib/actions/profile'
import { requireViewer } from '@/lib/auth'
import { humanize, ROLE_LABEL, storageUrl } from '@/lib/format'

export const metadata: Metadata = { title: 'Profile' }

export default async function ProfilePage() {
  const viewer = await requireViewer()
  const p = viewer.profile
  return (
    <>
      <PageHeader
        title="Profile"
        description="This is how other members — and, if you choose, the public — see you."
        actions={p.is_public && p.handle && viewer.isActive && <Link href={`/people/${p.handle}`} className="link text-sm">View public profile</Link>}
      />
      <div className="grid gap-8 lg:grid-cols-[1fr_20rem]">
        <ActionForm action={updateProfile} submitLabel="Save profile">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field name="full_name" label="Full name" defaultValue={p.full_name} required />
            <Field name="handle" label="Profile address" defaultValue={p.handle} placeholder="your-name" hint="Used in your public URL: /people/your-name" />
          </div>
          <Field name="headline" label="Headline" defaultValue={p.headline} placeholder="e.g. MSc student working on causal inference" />
          <Field name="bio" label="About you" as="textarea" rows={6} defaultValue={p.bio} />
          <div className="grid gap-5 sm:grid-cols-2">
            <Field name="location" label="Location" defaultValue={p.location} />
            <Field name="expertise" label="Expertise" defaultValue={p.expertise.join(', ')} hint="Comma separated, up to 12." />
          </div>
          <div className="grid gap-5 sm:grid-cols-3">
            <Field name="website_url" label="Website" type="url" defaultValue={p.website_url} placeholder="https://" />
            <Field name="github_url" label="GitHub" type="url" defaultValue={p.github_url} placeholder="https://github.com/…" />
            <Field name="linkedin_url" label="LinkedIn" type="url" defaultValue={p.linkedin_url} placeholder="https://linkedin.com/in/…" />
          </div>
          <Checkbox name="is_public" label="Show my profile in the public directory" hint="Your email is never shown. Signed-in members can always see active members’ profiles." defaultChecked={p.is_public} />
        </ActionForm>

        <div className="space-y-6">
          <Panel title="Photo">
            <div className="mb-4 flex items-center gap-4">
              <Avatar name={p.full_name || viewer.email} src={storageUrl('avatars', p.avatar_path)} size={64} />
              <p className="text-sm text-muted">PNG, JPEG or WebP, up to 2 MB.</p>
            </div>
            <ActionForm action={uploadAvatar} submitLabel="Upload photo" pendingLabel="Uploading…" variant="secondary">
              <Field name="avatar" label="Choose image" type="file" accept="image/png,image/jpeg,image/webp" />
            </ActionForm>
          </Panel>
          <Panel title="Membership">
            <dl className="space-y-3 text-sm">
              <div><dt className="text-muted">Status</dt><dd className="font-medium">{humanize(p.status)}</dd></div>
              <div><dt className="text-muted">Category</dt><dd className="font-medium">{humanize(p.membership_category)}</dd></div>
              <div><dt className="text-muted">Roles</dt><dd className="font-medium">{viewer.roles.map((r) => ROLE_LABEL[r]).join(', ') || '—'}</dd></div>
            </dl>
          </Panel>
        </div>
      </div>
    </>
  )
}
