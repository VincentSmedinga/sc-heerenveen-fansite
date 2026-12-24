import { PlayersBar } from '#src/playersBar'

// Render on each request, like the page it belongs to.
export const dynamic = 'force-dynamic'

/** The bar above the assists of a player: that of his page, without a current sub-page. */
export default async function PlayerAssistsSubnav() {
  return PlayersBar({ current: undefined })
}
