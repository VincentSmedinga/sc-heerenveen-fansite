import { PlayersBar } from '#src/playersBar'

// Render on each request, like the page it belongs to.
export const dynamic = 'force-dynamic'

/**
 * The bar of /spelers/overzicht, with Overzicht as the current sub-page.
 */
export default function PlayersOverviewSubnav() {
  return PlayersBar({ current: 'overview' })
}
