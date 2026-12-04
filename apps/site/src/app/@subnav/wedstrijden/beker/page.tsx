import { MatchesBar } from '#src/matchesBar'

// Render on each request, like the page it belongs to.
export const dynamic = 'force-dynamic'

/**
 * The bar of /wedstrijden/beker, with Beker as the current sub-page. The page has no choice, so
 * the bar reads no `?competitie=` either. Without this route the address would get the bar of a
 * season.
 */
export default function CupSubnav() {
  return MatchesBar({ current: 'cup' })
}
