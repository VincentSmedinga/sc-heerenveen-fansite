import type { PlayerPage } from './player-page'

import { reasonOf } from './errors'
import { urlOf } from './metadata'
import { playerAddress } from './player-address'
import { loadPlayerSeasons } from './player-seasons'
import { playerCardAlt, playerCardElement, playerCardOf } from './player-share-card'
import { shareCardSize, shareCardVersion } from './share-card'

/** The address of the card of a player, without the mark of what it shows. */
export const playerShareImagePath = (slug: string) => `/deelafbeelding/speler/${slug}`

/**
 * The card of a player as it is now: its elements, its mark and its text. It throws when his
 * seasons or the files of the drawing can't be read.
 */
export async function loadPlayerShareCard(page: PlayerPage) {
  const content = playerCardOf(page, await loadPlayerSeasons(page.personId))
  const card = playerCardElement(content)

  return { alt: playerCardAlt(content), card, version: shareCardVersion(card) }
}

/**
 * The picture of a shared link to the page of a player, or undefined when we can't tell what
 * is on it (logged): then the page keeps the shield.
 */
export async function playerShareImage(page: PlayerPage) {
  try {
    const { alt, version } = await loadPlayerShareCard(page)

    return { alt, ...shareCardSize, url: `${urlOf(playerShareImagePath(page.slug))}?v=${version}` }
  } catch (error) {
    console.error(`Could not make the share image of ${playerAddress(page.slug)}: ${reasonOf(error)}`)

    return undefined
  }
}
