import { SiteFooter } from '@/components/site/footer'
import { SiteHeader } from '@/components/site/header'
import PublicNotFound from './(public)/not-found'

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main id="main"><PublicNotFound /></main>
      <SiteFooter />
    </>
  )
}
