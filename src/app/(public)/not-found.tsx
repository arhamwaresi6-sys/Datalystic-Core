import { ButtonLink } from '@/components/ui/button'

export default function NotFound() {
  return (
    <div className="container py-28">
      <p className="tabular text-sm text-muted">404</p>
      <h1 className="mt-2 text-h1 font-semibold">This page isn’t here.</h1>
      <p className="mt-4 max-w-measure text-muted">It may have been moved, unpublished, or never existed. Check the address or go back to the homepage.</p>
      <ButtonLink href="/" className="mt-8">Go to the homepage</ButtonLink>
    </div>
  )
}
