import { PlayersBar } from '#src/playersBar'

// Render on each request, like the page it belongs to.
export const dynamic = 'force-dynamic'

/**
 * The bar of /spelers, the selection of the current season, with no current sub-page.
 */
export default function PlayersSubnav() {
  return PlayersBar({ current: undefined })
}
