import { reasonOf } from '#src/errors'
import { loadMatchShareCard } from '#src/match-share-image'
import { shareCardResponse, shieldResponse } from '#src/share-card-draw'

// Render on each request: the card follows the data.
export const dynamic = 'force-dynamic'

/**
 * The share image of a match (#2903). The mark `v` in the address says which card was asked
 * for; any mark gives the card of now. An address without a page is 404, without drawing. When
 * the match can't be read the answer is the shield.
 */
export async function GET(request: Request, { params }: { params: Promise<{ seizoen: string; wedstrijd: string }> }) {
  const { seizoen, wedstrijd } = await params

  try {
    const loaded = await loadMatchShareCard(seizoen, wedstrijd)

    if (loaded === undefined) {
      return new Response(null, { status: 404 })
    }

    return shareCardResponse({
      card: loaded.card,
      current: new URL(request.url).searchParams.get('v') === loaded.version,
      key: `match ${seizoen}/${wedstrijd} ${loaded.version}`,
    })
  } catch (error) {
    console.error(`Could not make the share image of the match ${seizoen}/${wedstrijd}: ${reasonOf(error)}`)

    return shieldResponse()
  }
}
