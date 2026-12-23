import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { cardsForShortcuts, cardShortcuts, contentShortcuts, pageCard, pageCards, withoutCards } from './page-cards'

const cards = (count: number) =>
  pageCards(
    ...Array.from({ length: count }, (_, index) => pageCard(`kaart-${index}`, `Kaart ${index}`, <p>{index}</p>)),
  )

describe('pageCard', () => {
  it('leaves out a card without anything to show', () => {
    expect(pageCards(pageCard('a', 'A', null), pageCard('b', 'B', undefined), pageCard('c', 'C', false))).toEqual([])
  })
})

describe('cardShortcuts', () => {
  it('has no bar with fewer than five cards', () => {
    expect(cardShortcuts(cards(cardsForShortcuts - 1))).toBeNull()
  })

  it('has a link to each card from five cards on', () => {
    const bar = cardShortcuts(cards(cardsForShortcuts))
    const html = bar === null ? '' : renderToStaticMarkup(bar)

    expect(html).toContain('Op deze pagina:')
    expect([...html.matchAll(/href="([^"]+)"/g)].map(([, href]) => href)).toEqual([
      '#kaart-0',
      '#kaart-1',
      '#kaart-2',
      '#kaart-3',
      '#kaart-4',
    ])
  })
})

describe('the key of the bar', () => {
  it('is a new one for a new list of cards, so the bar follows every link of it', () => {
    expect(cardShortcuts(cards(cardsForShortcuts))?.key).toBe(cardShortcuts(cards(cardsForShortcuts))?.key)
    expect(cardShortcuts(cards(cardsForShortcuts))?.key).not.toBe(cardShortcuts(cards(cardsForShortcuts + 1))?.key)
  })
})

describe('contentShortcuts', () => {
  it('has no bar for a page that is not found, has no cards or cannot be read', async () => {
    expect(await contentShortcuts(async () => undefined)).toBeNull()
    expect(await contentShortcuts(async () => withoutCards(<p />))).toBeNull()
    expect(await contentShortcuts(async () => Promise.reject(new Error('no database')))).toBeNull()
  })
})
