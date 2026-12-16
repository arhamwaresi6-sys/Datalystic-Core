import 'server-only'
import { createClient } from '@/lib/supabase/server'
import type { Activity, Article, DirectoryMember, GovernanceDocument, Milestone, Team } from '@/types/db'

/**
 * Read models for the public site. Every query runs under RLS as the current
 * visitor (anon or signed in), so drafts and private records never leak.
 */

export async function getPublicStats() {
  const supabase = await createClient()
  const { data } = await supabase.rpc('public_stats')
  return (data ?? { members: 0, teams: 0, activities: 0, articles: 0 }) as { members: number; teams: number; activities: number; articles: number }
}

export async function listMembers(opts: { q?: string; role?: string; limit?: number } = {}) {
  const supabase = await createClient()
  let query = supabase.from('member_directory').select('*').order('full_name').limit(opts.limit ?? 120)
  if (opts.q) query = query.or(`full_name.ilike.%${opts.q.replace(/[%,()]/g, '')}%,headline.ilike.%${opts.q.replace(/[%,()]/g, '')}%`)
  if (opts.role) query = query.contains('roles', [opts.role])
  const { data } = await query
  return (data ?? []) as DirectoryMember[]
}

export async function getMemberByHandle(handle: string) {
  const supabase = await createClient()
  const { data } = await supabase.from('member_directory').select('*').eq('handle', handle).maybeSingle()
  return data as DirectoryMember | null
}

export async function listTeams() {
  const supabase = await createClient()
  const { data } = await supabase.from('team_directory').select('*').eq('is_active', true).order('name')
  return (data ?? []) as Team[]
}

export async function getTeam(slug: string) {
  const supabase = await createClient()
  const { data } = await supabase.from('team_directory').select('*').eq('slug', slug).maybeSingle()
  return data as Team | null
}

export async function listActivities(opts: { status?: string; teamId?: string; limit?: number } = {}) {
  const supabase = await createClient()
  let query = supabase.from('activities').select('*').neq('status', 'draft').order('starts_at', { ascending: false, nullsFirst: false }).limit(opts.limit ?? 60)
  if (opts.status) query = query.eq('status', opts.status)
  if (opts.teamId) query = query.eq('team_id', opts.teamId)
  const { data } = await query
  return (data ?? []) as Activity[]
}

export async function getActivity(slug: string) {
  const supabase = await createClient()
  const { data: activity } = await supabase.from('activities').select('*').eq('slug', slug).neq('status', 'draft').maybeSingle<Activity>()
  if (!activity) return null
  const [{ data: milestones }, { data: team }] = await Promise.all([
    supabase.from('milestones').select('*').eq('activity_id', activity.id).order('position'),
    activity.team_id ? supabase.from('teams').select('name, slug').eq('id', activity.team_id).maybeSingle() : Promise.resolve({ data: null }),
  ])
  return { activity, milestones: (milestones ?? []) as Milestone[], team: team as { name: string; slug: string } | null }
}

export async function listArticles(opts: { category?: string; limit?: number; q?: string } = {}) {
  const supabase = await createClient()
  let query = supabase.from('articles').select('id, slug, title, excerpt, category, tags, cover_path, published_at, author_id').eq('status', 'published').order('published_at', { ascending: false }).limit(opts.limit ?? 50)
  if (opts.category) query = query.eq('category', opts.category)
  if (opts.q) query = query.ilike('title', `%${opts.q.replace(/[%,()]/g, '')}%`)
  const { data } = await query
  return (data ?? []) as Pick<Article, 'id' | 'slug' | 'title' | 'excerpt' | 'category' | 'tags' | 'cover_path' | 'published_at' | 'author_id'>[]
}

export async function getArticle(slug: string) {
  const supabase = await createClient()
  const { data: article } = await supabase.from('articles').select('*').eq('slug', slug).eq('status', 'published').maybeSingle<Article>()
  if (!article) return null
  const { data: author } = article.author_id
    ? await supabase.from('member_directory').select('full_name, handle, headline, avatar_path').eq('id', article.author_id).maybeSingle()
    : { data: null }
  return { article, author: author as Pick<DirectoryMember, 'full_name' | 'handle' | 'headline' | 'avatar_path'> | null }
}

export async function listGovernance() {
  const supabase = await createClient()
  const { data } = await supabase.from('governance_documents').select('id, slug, title, summary, category, version, effective_date, updated_at').eq('status', 'published').order('category').order('title')
  return (data ?? []) as GovernanceDocument[]
}

export async function getGovernanceDoc(slug: string) {
  const supabase = await createClient()
  const { data } = await supabase.from('governance_documents').select('*').eq('slug', slug).eq('status', 'published').maybeSingle()
  return data as GovernanceDocument | null
}
