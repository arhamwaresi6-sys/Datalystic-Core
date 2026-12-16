import type { Metadata } from 'next'
import Link from 'next/link'
import { ButtonLink } from '@/components/ui/button'
import { EmptyState, PageHeader, StatusBadge, Table, Td, Th } from '@/components/ui/display'
import { requirePermission } from '@/lib/auth'
import { nameMap } from '@/lib/data/admin'
import { createClient } from '@/lib/supabase/server'
import { formatDate, humanize } from '@/lib/format'
import type { Article } from '@/types/db'

export const metadata: Metadata = { title: 'Articles' }

export default async function ArticlesAdmin() {
  await requirePermission('content.manage')
  const supabase = await createClient()
  const { data } = await supabase.from('articles').select('id, slug, title, category, status, author_id, published_at, updated_at').order('updated_at', { ascending: false })
  const rows = (data ?? []) as Article[]
  const authors = await nameMap(rows.map((r) => r.author_id))
  return (
    <>
      <PageHeader title="Articles" description="Research write-ups, tutorials, news and resources." actions={<ButtonLink href="/admin/articles/new">New article</ButtonLink>} />
      {rows.length ? (
        <Table>
          <thead><tr><Th>Title</Th><Th>Category</Th><Th>Author</Th><Th>Updated</Th><Th>Status</Th></tr></thead>
          <tbody>
            {rows.map((a) => (
              <tr key={a.id} className="hover:bg-sunken/40">
                <Td><Link href={`/admin/articles/${a.id}`} className="font-medium hover:text-accent">{a.title}</Link></Td>
                <Td>{humanize(a.category)}</Td>
                <Td className="text-muted">{a.author_id ? authors.get(a.author_id) : '—'}</Td>
                <Td className="tabular">{formatDate(a.updated_at)}</Td>
                <Td><StatusBadge value={a.status} /></Td>
              </tr>
            ))}
          </tbody>
        </Table>
      ) : <EmptyState title="No articles yet" action={<ButtonLink href="/admin/articles/new">Write the first article</ButtonLink>} />}
    </>
  )
}
