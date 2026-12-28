import { MatchesBar } from '#src/matchesBar'

// Render on each request, like the page it belongs to.
export const dynamic = 'force-dynamic'

/**
 * The bar of the page of one European season, such as /wedstrijden/europa/2008-09: Europa is
 * the current sub-page, and the links keep the season. The page has no choice of competition.
 */
export default async function EuropeSeasonSubnav({ params }: { params: Promise<{ seizoen: string }> }) {
  return MatchesBar({ current: 'europe', seasonSlug: (await params).seizoen })
}
