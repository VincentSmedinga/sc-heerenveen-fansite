import { matchShortcuts } from '#src/app/wedstrijden/[seizoen]/[wedstrijd]/report-page'

// Render on each request, like the page it belongs to, so the build never reads the database.
export const dynamic = 'force-dynamic'

/** The bar of the page of a match (see `cardShortcuts`). */
export default async function Shortcuts({ params }: { params: Promise<{ seizoen: string; wedstrijd: string }> }) {
  const { seizoen, wedstrijd } = await params

  return matchShortcuts(seizoen, wedstrijd)
}
