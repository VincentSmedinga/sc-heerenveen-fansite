import { PlayersBar } from '#src/playersBar'

// Render on each request, like the page it belongs to.
export const dynamic = 'force-dynamic'

/**
 * The bar of /spelers/overzicht/land, the overview by country, with Overzicht as the current
 * sub-page.
 */
export default function PlayersByCountrySubnav() {
  return PlayersBar({ current: 'overview' })
}
