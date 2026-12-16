import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArticleForm } from '@/components/app/content-forms'
import { ActionForm, Field, Hidden } from '@/components/ui/form'
import { Notice, PageHeader, Panel, StatusBadge } from '@/components/ui/display'
import { deleteArticle, setArticleStatus, uploadCover } from '@/lib/actions/content'
import { requirePermission } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { formatDateTime, storageUrl } from '@/lib/format'
import type { Article } from '@/types/db'

export const metadata: Metadata = { title: 'Edit article' }

export default async function EditArticle({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ created?: string }> }) {
  await requirePermission('content.manage')
  const { id } = await params
  const { created } = await searchParams
  const supabase = await createClient()
  const { data: a } = await supabase.from('articles').select('*').eq('id', id).maybeSingle<Article>()
  if (!a) notFound()
  const cover = storageUrl('article-covers', a.cover_path)

  return (
    <>
      <Link href="/admin/articles" className="text-sm text-muted hover:text-ink">← Articles</Link>
      <div className="mt-4"><PageHeader title={a.title} actions={<><StatusBadge value={a.status} />{a.status === 'published' && <Link href={`/articles/${a.slug}`} className="link text-sm">View live</Link>}</>} /></div>
      {created && <div className="mb-6"><Notice tone="signal">Draft created. Publish it when it’s ready.</Notice></div>}
      <div className="grid gap-8 xl:grid-cols-[1fr_20rem]">
        <ArticleForm article={a} />
        <div className="space-y-6">
          <Panel title="Publishing" description={a.published_at ? `First published ${formatDateTime(a.published_at)}` : 'Not published yet.'}>
            <div className="flex flex-wrap gap-2">
              {a.status !== 'published' && (
                <ActionForm action={setArticleStatus} submitLabel="Publish" pendingLabel="Publishing…" inline confirm="Publish this article publicly?">
                  <Hidden name="id" value={a.id} /><Hidden name="status" value="published" />
                </ActionForm>
              )}
              {a.status === 'published' && (
                <ActionForm action={setArticleStatus} submitLabel="Unpublish" pendingLabel="…" variant="secondary" inline>
                  <Hidden name="id" value={a.id} /><Hidden name="status" value="draft" />
                </ActionForm>
              )}
              {a.status !== 'archived' && (
                <ActionForm action={setArticleStatus} submitLabel="Archive" pendingLabel="…" variant="ghost" inline>
                  <Hidden name="id" value={a.id} /><Hidden name="status" value="archived" />
                </ActionForm>
              )}
            </div>
          </Panel>
          <Panel title="Cover image">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {cover && <img src={cover} alt="" className="mb-4 w-full rounded-control border border-line" />}
            <ActionForm action={uploadCover} submitLabel="Upload cover" pendingLabel="Uploading…" variant="secondary">
              <Hidden name="id" value={a.id} />
              <Field name="cover" label="Image" type="file" accept="image/png,image/jpeg,image/webp" hint="Up to 5 MB." />
            </ActionForm>
          </Panel>
          {a.status !== 'published' && (
            <Panel title="Delete draft">
              <ActionForm action={deleteArticle} submitLabel="Delete article" pendingLabel="Deleting…" variant="danger" confirm="Delete this article permanently? This can’t be undone.">
                <Hidden name="id" value={a.id} />
              </ActionForm>
            </Panel>
          )}
        </div>
      </div>
    </>
  )
}
