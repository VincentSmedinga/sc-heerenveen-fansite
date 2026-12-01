import { MatchesBar } from '#src/matchesBar'

// Render on each request, like the page it belongs to.
export const dynamic = 'force-dynamic'

/**
 * The bar of /wedstrijden/seizoen, with Seizoen as the current sub-page. The page has no choice
 * of competition, so the bar reads no `?competitie=` either. Without this route the address
 * would get the bar of a season.
 */
export default function SeasonThemeSubnav() {
  return MatchesBar({ current: 'season' })
}
