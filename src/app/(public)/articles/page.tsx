import type { Metadata } from 'next'
import Link from 'next/link'
import { ArticleList, PageIntro } from '@/components/site/lists'
import { EmptyState } from '@/components/ui/display'
import { cn } from '@/components/ui/cn'
import { listArticles } from '@/lib/data/public'

export const metadata: Metadata = { title: 'Articles' }
const CATS = ['article', 'research', 'tutorial', 'news', 'resource']

export default async function ArticlesPage({ searchParams }: { searchParams: Promise<{ category?: string; q?: string }> }) {
  const { category, q } = await searchParams
  const cat = category && CATS.includes(category) ? category : undefined
  const articles = await listArticles({ category: cat, q })
  return (
    <div className="container">
      <PageIntro title="Articles">Writing from our members: research, tutorials, news and resources.</PageIntro>
      <div className="my-8 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <nav aria-label="Filter by category" className="flex flex-wrap gap-2">
          {[undefined, ...CATS].map((c) => (
            <Link key={c ?? 'all'} href={c ? `/articles?category=${c}` : '/articles'} aria-current={cat === c ? 'page' : undefined}
              className={cn('rounded-full border px-4 py-1.5 text-sm capitalize', cat === c ? 'border-ink bg-ink text-paper' : 'border-line hover:border-ink/40')}>
              {c ?? 'All'}
            </Link>
          ))}
        </nav>
        <form role="search" className="flex gap-2">
          {cat && <input type="hidden" name="category" value={cat} />}
          <label htmlFor="aq" className="sr-only">Search articles</label>
          <input id="aq" name="q" defaultValue={q} placeholder="Search titles" className="field-input w-56" />
        </form>
      </div>
      {articles.length ? <ArticleList articles={articles} /> : (
        <EmptyState title={q ? `No articles match “${q}”` : 'No articles published here yet'}>
          {q || cat ? <Link href="/articles" className="link">Clear filters</Link> : 'Members publish articles after editorial review.'}
        </EmptyState>
      )}
    </div>
  )
}
