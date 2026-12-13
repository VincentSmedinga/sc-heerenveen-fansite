import { PlayersBar } from '#src/playersBar'

// Render on each request, like the page it belongs to.
export const dynamic = 'force-dynamic'

/**
 * The bar of the list of the club top scorers, a page below Historie, which stays current. The
 * page has no choice of competition, so the bar reads no `?competitie=` either.
 */
export default function ClubTopScorersSubnav() {
  return PlayersBar({ current: 'history' })
}
