import { europePath, pickedSeasonResponse } from '#src/season-page'

// Reads the seasons from the database on each request, like the page it sends visitors to.
export const dynamic = 'force-dynamic'

/**
 * What the button "Toon" of the season picker of Europa asks for,
 * `/wedstrijden/europa/kies?seizoen=2004-05` (see pickedSeasonResponse).
 */
export const GET = (request: Request) => pickedSeasonResponse(request, europePath, { seasonsBelow: true })
