import type { ReactElement } from 'react'

import { renderToStaticMarkup } from 'react-dom/server'
import { expect } from 'vitest'

import { cardsForShortcuts } from './page-cards'

/**
 * Holds the bar of a page against the page itself, in HTML: with `cardsForShortcuts` cards or
 * more it links to the heading of each card, in the order of the page, and with fewer there is
 * no bar. Returns the number of cards, so a test can say which of the two it meant.
 */
export function expectShortcuts(bar: null | ReactElement, page: string) {
  const cards = [...page.matchAll(/<h2 [^>]*?id="([^"]+)"/g)].map(([, id]) => `#${id}`)
  const links =
    bar === null ? [] : [...renderToStaticMarkup(bar).matchAll(/<a [^>]*?href="([^"]+)"/g)].map(([, href]) => href)

  expect(links).toEqual(cards.length < cardsForShortcuts ? [] : cards)

  return cards.length
}
