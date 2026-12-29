import { reasonOf } from '#src/errors'
import { loadPlayerPage } from '#src/player-page'
import { loadPlayerShareCard, playerShareImagePath } from '#src/player-share-image'
import { shareCardResponse, shieldResponse } from '#src/share-card-draw'

// Render on each request: the card follows the data.
export const dynamic = 'force-dynamic'

/**
 * The share image of a player (#2902). The mark `v` in the address says which card was asked
 * for; any mark gives the card of now. An older slug of a player leads to the one of now, and a
 * slug of nobody is 404, without drawing. When the data can't be read the answer is the shield.
 */
export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const loaded = await loadPlayerPage(slug)

  if (loaded.kind === 'unknown') {
    return new Response(null, { status: 404 })
  }
  if (loaded.kind === 'moved') {
    const mark = new URL(request.url).search

    return new Response(null, { headers: { Location: `${playerShareImagePath(loaded.slug)}${mark}` }, status: 308 })
  }
  if (loaded.kind === 'error') {
    console.error(`Could not read the player of the share image ${slug}: ${loaded.reason}`)

    return shieldResponse()
  }

  try {
    const { card, version } = await loadPlayerShareCard(loaded.page)

    return shareCardResponse({
      card,
      current: new URL(request.url).searchParams.get('v') === version,
      key: `player ${loaded.page.slug} ${version}`,
    })
  } catch (error) {
    console.error(`Could not make the share image of ${slug}: ${reasonOf(error)}`)

    return shieldResponse()
  }
}
