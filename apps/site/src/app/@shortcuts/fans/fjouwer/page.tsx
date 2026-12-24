import { fjouwerShortcuts } from '#src/app/fans/fjouwer/page'

// Render on each request, like the page it belongs to, so the build never reads the database.
export const dynamic = 'force-dynamic'

/** The bar of Fjouwer (see `cardShortcuts`). */
export default function Shortcuts() {
  return fjouwerShortcuts()
}
