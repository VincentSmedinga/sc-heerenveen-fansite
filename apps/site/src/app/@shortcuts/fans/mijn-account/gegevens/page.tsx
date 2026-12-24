import { myDataShortcuts } from '#src/app/fans/mijn-account/gegevens/page'

// Render on each request, like the page it belongs to, so the build never reads the database.
export const dynamic = 'force-dynamic'

/** The bar of "Alles wat we van je bewaren" (see `cardShortcuts`). */
export default function Shortcuts() {
  return myDataShortcuts()
}
