import { PlayersBar } from '#src/playersBar'

// Render on each request, like the page it belongs to.
export const dynamic = 'force-dynamic'

/**
 * The bar of /spelers/historie, with Historie as the current sub-page. The page has no choice
 * of competition, so the bar reads no `?competitie=` either.
 */
export default function PlayersHistorySubnav() {
  return PlayersBar({ current: 'history' })
}
