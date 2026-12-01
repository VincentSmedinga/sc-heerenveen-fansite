import { pickedSeasonResponse, seasonThemePath } from '#src/season-page'

// Reads the seasons from the database on each request, like the page it sends visitors to.
export const dynamic = 'force-dynamic'

/**
 * What the button "Toon" of the season picker asks for,
 * `/wedstrijden/seizoen/kies?seizoen=2025-26` (see pickedSeasonResponse). Seizoen counts no
 * "all seasons" and has no choice of competition, so it keeps neither.
 */
export const GET = (request: Request) => pickedSeasonResponse(request, seasonThemePath)
