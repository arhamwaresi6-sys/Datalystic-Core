import { getViewer } from '@/lib/auth'
import { HeaderNav } from './header-nav'

export async function SiteHeader() {
  const viewer = await getViewer()
  return <HeaderNav signedIn={!!viewer} name={viewer?.profile.full_name || viewer?.email || ''} />
}
