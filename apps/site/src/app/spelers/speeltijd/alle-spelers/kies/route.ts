import { sortFieldsOf } from '#src/all-players-table'
import { pickedSeasonResponse, playerPlayingTimePath } from '#src/season-page'

// Reads the seasons from the database on each request, like the page it sends visitors to.
export const dynamic = 'force-dynamic'

/**
 * What the button "Toon" of the season picker of the page of all players asks for,
 * `/spelers/speeltijd/alle-spelers/kies?seizoen=2025-26`. It sends the visitor on to the
 * address of that season, with the choice of competition, as Speeltijd does (see
 * pickedSeasonResponse): the address of Speeltijd of the season, with `/alle-spelers` before
 * the choice. A value that is no season goes to the page of the current season. The order of
 * the table goes along too, when it is a known one (see sortFieldsOf).
 */
export async function GET(request: Request) {
  const response = await pickedSeasonResponse(request, playerPlayingTimePath, { keepCompetition: true })
  const [address = playerPlayingTimePath, query] = (response.headers.get('Location') ?? '').split('?')
  const season = address === playerPlayingTimePath ? '' : address.slice(playerPlayingTimePath.length)

  const { searchParams } = new URL(request.url)
  const once = (name: string) => (searchParams.getAll(name).length === 1 ? searchParams.get(name)! : undefined)
  const params = new URLSearchParams(query)

  for (const [name, value] of Object.entries(sortFieldsOf(once('sorteer'), once('richting')))) {
    params.set(name, value)
  }

  const search = params.toString()

  return new Response(null, {
    headers: { Location: `${playerPlayingTimePath}${season}/alle-spelers${search === '' ? '' : `?${search}`}` },
    status: 303,
  })
}
