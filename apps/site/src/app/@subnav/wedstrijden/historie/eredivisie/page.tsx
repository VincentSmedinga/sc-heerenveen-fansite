import { MatchesBar } from '#src/matchesBar'

// Render on each request, like the page it belongs to.
export const dynamic = 'force-dynamic'

/** The bar of /wedstrijden/historie/eredivisie, a page below Historie, which stays current. */
export default function AllTimeEredivisieSubnav() {
  return MatchesBar({ current: 'history' })
}
