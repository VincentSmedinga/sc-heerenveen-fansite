import { predictionShortcuts } from '#src/app/fans/foarsizzing/page'

// Render on each request, like the page it belongs to, so the build never reads the database.
export const dynamic = 'force-dynamic'

/** The bar of Foarsizzing (see `cardShortcuts`). */
export default function Shortcuts() {
  return predictionShortcuts()
}
