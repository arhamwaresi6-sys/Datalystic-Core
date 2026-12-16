import { ActionForm, Checkbox, Field, Hidden } from '@/components/ui/form'
import { saveActivity, saveArticle } from '@/lib/actions/content'
import { toInputDateTime } from '@/lib/format'
import type { Activity, Article } from '@/types/db'

const KINDS = ['workshop', 'project', 'seminar', 'competition', 'study_group', 'hackathon', 'event']
const label = (v: string) => (v[0]!.toUpperCase() + v.slice(1)).replace('_', ' ')

export function ActivityForm({ activity, teams }: { activity?: Activity; teams: { id: string; name: string }[] }) {
  return (
    <ActionForm action={saveActivity} submitLabel={activity ? 'Save activity' : 'Create activity'} pendingLabel="Saving…">
      {activity && <Hidden name="id" value={activity.id} />}
      <Field name="title" label="Title" defaultValue={activity?.title} required />
      <Field name="slug" label="Web address" defaultValue={activity?.slug} placeholder="intro-to-pandas" hint="Lowercase letters, numbers and hyphens. Appears as /activities/…" required />
      <div className="grid gap-5 sm:grid-cols-3">
        <Field name="kind" label="Type" as="select" defaultValue={activity?.kind ?? 'workshop'} options={KINDS.map((k) => ({ value: k, label: label(k) }))} />
        <Field name="status" label="Status" as="select" defaultValue={activity?.status ?? 'draft'} options={['draft', 'planned', 'active', 'completed', 'archived'].map((s) => ({ value: s, label: label(s) }))} hint="Drafts are hidden." />
        <Field name="team_id" label="Team" as="select" defaultValue={activity?.team_id ?? ''} options={[{ value: '', label: 'Whole community' }, ...teams.map((t) => ({ value: t.id, label: t.name }))]} />
      </div>
      <div className="grid gap-5 sm:grid-cols-3">
        <Field name="starts_at" label="Starts" type="datetime-local" defaultValue={toInputDateTime(activity?.starts_at)} />
        <Field name="ends_at" label="Ends" type="datetime-local" defaultValue={toInputDateTime(activity?.ends_at)} />
        <Field name="location" label="Location" defaultValue={activity?.location} placeholder="Online, or a venue" />
      </div>
      <Field name="summary" label="Summary" as="textarea" rows={2} defaultValue={activity?.summary} hint="One or two sentences for listings." />
      <Field name="body" label="Full description" as="textarea" rows={10} defaultValue={activity?.body} hint="Markdown supported." />
      <Checkbox name="is_public" label="Visible to the public" hint="When unchecked, only signed-in members can see it." defaultChecked={activity?.is_public ?? true} />
    </ActionForm>
  )
}

export function ArticleForm({ article }: { article?: Article }) {
  return (
    <ActionForm action={saveArticle} submitLabel={article ? 'Save article' : 'Create draft'} pendingLabel="Saving…">
      {article && <Hidden name="id" value={article.id} />}
      <Field name="title" label="Title" defaultValue={article?.title} required />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field name="slug" label="Web address" defaultValue={article?.slug} placeholder="why-feature-scaling-matters" required />
        <Field name="category" label="Category" as="select" defaultValue={article?.category ?? 'article'} options={['article', 'research', 'tutorial', 'news', 'resource'].map((c) => ({ value: c, label: label(c) }))} />
      </div>
      <Field name="excerpt" label="Excerpt" as="textarea" rows={2} defaultValue={article?.excerpt} hint="Shown in listings and search results." />
      <Field name="body" label="Body" as="textarea" rows={18} defaultValue={article?.body} hint="Markdown: ## headings, **bold**, lists, links, tables and code blocks." />
      <Field name="tags" label="Tags" defaultValue={article?.tags.join(', ')} hint="Comma separated, up to 10." />
    </ActionForm>
  )
}
