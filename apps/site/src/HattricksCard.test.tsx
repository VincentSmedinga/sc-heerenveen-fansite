import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { HattricksCard } from './AllTimePlayersCards'

// The card Hattricks ends with a link to the page that has them all (#2059). The card is
// made up.

const cardOf = (total: number, competition: 'all' | 'cup' = 'all') =>
  renderToStaticMarkup(<HattricksCard competition={competition} hattricks={{ top: [], total }} matches={[]} />)

const linkOf = (html: string) => {
  const [, href, words] = /<a [^>]*href="([^"]*)"[^>]*>(.*?)<\/a>/s.exec(html.split('</h2>')[1] ?? '') ?? []

  return [href, words?.replaceAll(/<[^>]*>/g, '')]
}

describe('HattricksCard', () => {
  it('names the link after the one hattrick, or after all of them', () => {
    expect(linkOf(cardOf(1))).toEqual(['/spelers/doelpunten/alle/hattricks', 'De hattrick'])
    expect(linkOf(cardOf(33))).toEqual(['/spelers/doelpunten/alle/hattricks', 'Alle 33 hattricks'])
  })

  it('keeps the chosen competition on the link', () => {
    expect(linkOf(cardOf(2, 'cup'))[0]).toBe('/spelers/doelpunten/alle/hattricks?competitie=beker')
  })

  it('has no closed block with every hattrick', () => {
    expect(cardOf(33)).not.toContain('<details')
  })
})
