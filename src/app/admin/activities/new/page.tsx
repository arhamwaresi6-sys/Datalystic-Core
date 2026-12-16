import type { Metadata } from 'next'
import Link from 'next/link'
import { ActivityForm } from '@/components/app/content-forms'
import { PageHeader } from '@/components/ui/display'
import { requirePermission } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'

export const metadata: Metadata = { title: 'New activity' }

export default async function NewActivity() {
  await requirePermission('activities.manage')
  const supabase = await createClient()
  const { data: teams } = await supabase.from('teams').select('id, name').eq('is_active', true).order('name')
  return (
    <>
      <Link href="/admin/activities" className="text-sm text-muted hover:text-ink">← Activities</Link>
      <div className="mt-4"><PageHeader title="New activity" description="Start as a draft; change the status to Planned when it’s ready to publish." /></div>
      <div className="max-w-3xl"><ActivityForm teams={teams ?? []} /></div>
    </>
  )
}
