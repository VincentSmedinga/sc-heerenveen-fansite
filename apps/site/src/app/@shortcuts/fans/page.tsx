import { fansShortcuts } from '#src/app/fans/page'

// Render on each request, like the page it belongs to, so the build never reads the database.
export const dynamic = 'force-dynamic'

/** The bar of the page Fans (see `cardShortcuts`). */
export default function Shortcuts({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  return fansShortcuts(searchParams)
}
