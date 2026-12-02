import { PlayersBar } from '#src/playersBar'

// Render on each request, like the page it belongs to.
export const dynamic = 'force-dynamic'

/**
 * The bar of /spelers/zoeken, with Zoeken as the current sub-page.
 */
export default function PlayerSearchSubnav() {
  return PlayersBar({ current: 'search' })
}
