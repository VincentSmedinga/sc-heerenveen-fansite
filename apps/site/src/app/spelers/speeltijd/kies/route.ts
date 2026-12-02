import { pickedSeasonResponse, playerPlayingTimePath } from '#src/season-page'

// Reads the seasons from the database on each request, like the page it sends visitors to.
export const dynamic = 'force-dynamic'

/**
 * What the button "Toon" of the season picker asks for,
 * `/spelers/speeltijd/kies?seizoen=2025-26` (see pickedSeasonResponse). The picker has no "Alle
 * seizoenen", so `alle` goes back to the base address, as any value that is not a season.
 */
export const GET = (request: Request) => pickedSeasonResponse(request, playerPlayingTimePath, { keepCompetition: true })
