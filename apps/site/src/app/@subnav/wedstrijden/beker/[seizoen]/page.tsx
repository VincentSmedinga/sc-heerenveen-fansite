import { MatchesBar } from '#src/matchesBar'

// Render on each request, like the page it belongs to.
export const dynamic = 'force-dynamic'

/**
 * The bar of the page of one season of the cup, such as /wedstrijden/beker/2008-09: Beker is
 * the current sub-page, and the links keep the season. The page has no choice of competition.
 */
export default async function CupSeasonSubnav({ params }: { params: Promise<{ seizoen: string }> }) {
  return MatchesBar({ current: 'cup', seasonSlug: (await params).seizoen })
}
