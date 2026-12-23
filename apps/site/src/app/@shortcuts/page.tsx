import { homeShortcuts } from '#src/app/page'

// Render on each request, like the page it belongs to, so the build never reads the database.
export const dynamic = 'force-dynamic'

/** The bar of the homepage (see `cardShortcuts`). */
export default function Shortcuts() {
  return homeShortcuts()
}
