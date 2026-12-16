import type { Metadata } from 'next'
import Link from 'next/link'
import { ArticleForm } from '@/components/app/content-forms'
import { PageHeader } from '@/components/ui/display'
import { requirePermission } from '@/lib/auth'

export const metadata: Metadata = { title: 'New article' }

export default async function NewArticle() {
  await requirePermission('content.manage')
  return (
    <>
      <Link href="/admin/articles" className="text-sm text-muted hover:text-ink">← Articles</Link>
      <div className="mt-4"><PageHeader title="New article" description="Articles start as drafts. Publish from the article’s page when it’s ready." /></div>
      <div className="max-w-3xl"><ArticleForm /></div>
    </>
  )
}
