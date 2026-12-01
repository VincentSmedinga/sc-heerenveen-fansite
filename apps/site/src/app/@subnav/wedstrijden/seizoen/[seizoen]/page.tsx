import { MatchesBar } from '#src/matchesBar'

// Render on each request, like the page it belongs to.
export const dynamic = 'force-dynamic'

/**
 * The bar of Seizoen of another season, such as /wedstrijden/seizoen/2025-26, with Seizoen as
 * the current sub-page. The page has no choice of competition, so the bar reads no
 * `?competitie=` either.
 */
export default async function OtherSeasonThemeSubnav({ params }: { params: Promise<{ seizoen: string }> }) {
  return MatchesBar({ current: 'season', seasonSlug: (await params).seizoen })
}
