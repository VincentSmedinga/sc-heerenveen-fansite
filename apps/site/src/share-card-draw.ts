import type { ReactElement } from 'react'

import { readFile } from 'node:fs/promises'
import path from 'node:path'

import { reasonOf } from './errors'
import { shareImage } from './pages'
import { shareCardSize } from './share-card'
import { shareFonts } from './share-card-font'

// Draws a share image and keeps it (#2902). The host has little memory, so the server draws one
// picture at a time, and keeps the last ones it drew. Each app process has its own queue and
// store. When drawing fails, the request gets the shield, so a shared link still has a picture.

/** The most pictures the server keeps in memory. A card is about 50 kB. */
export const keptPictureLimit = 50

/** A year: the address of a card changes when the card does. */
export const currentPictureCache = 'public, max-age=31536000, immutable'

/** Five minutes: an old or made-up mark, or the shield instead of a card. */
export const shortPictureCache = 'public, max-age=300'

// The last drawn and the ones being drawn, by their mark. A map keeps the order of insertion,
// and a picture that is asked for moves to the end.
const kept = new Map<string, Promise<ArrayBuffer>>()
let last: Promise<unknown> = Promise.resolve()

/**
 * The PNG of a card. `key` names what it shows: the same key is drawn once. A drawing that
 * fails isn't kept.
 */
export function drawShareCard(key: string, card: ReactElement): Promise<ArrayBuffer> {
  const found = kept.get(key)

  if (found !== undefined) {
    kept.delete(key)
    kept.set(key, found)

    return found
  }

  const picture = inTurn(() => render(card))

  kept.set(key, picture)
  for (const oldest of kept.keys()) {
    if (kept.size <= keptPictureLimit) {
      break
    }
    kept.delete(oldest)
  }
  picture.catch(() => kept.delete(key))

  return picture
}

/**
 * The answer to a request for a card: the drawn picture, kept for a year when the address has
 * the mark of the card of now, or the shield when drawing fails.
 */
export async function shareCardResponse({ card, current, key }: { card: ReactElement; current: boolean; key: string }) {
  try {
    return pictureResponse(await drawShareCard(key, card), current ? currentPictureCache : shortPictureCache)
  } catch (error) {
    console.error(`Could not draw the share image ${key}: ${reasonOf(error)}`)

    return shieldResponse()
  }
}

/** The shield, for when there is no card to give. It may be kept only a short time. */
export async function shieldResponse() {
  return pictureResponse(await readFile(path.join(process.cwd(), 'public', shareImage.path)), shortPictureCache)
}

/** Runs `work` after all work before it has ended, so at most one runs at a time. */
function inTurn<T>(work: () => Promise<T>) {
  const next = last.then(work, work)

  last = next.then(
    () => undefined,
    () => undefined,
  )

  return next
}

function pictureResponse(body: ArrayBuffer | Uint8Array<ArrayBuffer>, cacheControl: string) {
  return new Response(body, {
    headers: { 'Cache-Control': cacheControl, 'Content-Type': 'image/png' },
  })
}

async function render(card: ReactElement) {
  // Loaded here, so a failure to load the drawing code is a failure to draw too.
  const { ImageResponse } = await import('next/og')

  return new ImageResponse(card, { ...shareCardSize, fonts: shareFonts().fonts }).arrayBuffer()
}
