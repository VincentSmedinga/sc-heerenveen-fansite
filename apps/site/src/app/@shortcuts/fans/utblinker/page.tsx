import { ratingShortcuts } from '#src/app/fans/utblinker/page'

// Render on each request, like the page it belongs to, so the build never reads the database.
export const dynamic = 'force-dynamic'

/** The bar of Útblinker (see `cardShortcuts`). */
export default function Shortcuts({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  return ratingShortcuts(searchParams)
}
