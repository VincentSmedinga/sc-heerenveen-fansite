import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { GameSide, gameSideLinks } from './GameLayout'

// Every card is a marker, so the test reads the order in which the layout puts them.
const cards = {
  lastRound: <p>vorige-ronde</p>,
  more: <p>meer</p>,
  points: <p>je-punten</p>,
  rules: <p>spelregels</p>,
  standing: <p>stand</p>,
  statistics: <p>in-cijfers</p>,
}

const orderOf = (html: string) => [...html.matchAll(/<p>([a-z-]+)<\/p>/g)].map((match) => match[1])

describe('the cards beside a game', () => {
  it('has "In cijfers" and then the rules without a login, whatever the page passes', () => {
    expect(orderOf(renderToStaticMarkup(<GameSide cards={cards} loggedIn={false} />))).toEqual([
      'in-cijfers',
      'spelregels',
    ])
  })

  it('has the points, the last round, the ranking, a card of the game and the rules with a login', () => {
    expect(orderOf(renderToStaticMarkup(<GameSide cards={cards} loggedIn />))).toEqual([
      'je-punten',
      'vorige-ronde',
      'stand',
      'meer',
      'spelregels',
    ])
  })

  it('leaves out a card that the game does not have, and keeps the order of the others', () => {
    const some = { lastRound: cards.lastRound, more: cards.more, rules: cards.rules }

    expect(orderOf(renderToStaticMarkup(<GameSide cards={some} loggedIn />))).toEqual([
      'vorige-ronde',
      'meer',
      'spelregels',
    ])
  })

  it('is one section, named, in the area beside the main content', () => {
    const html = renderToStaticMarkup(<GameSide cards={cards} label="De cijfers" loggedIn={false} />)

    expect(html).toContain('aria-label="De cijfers"')
    expect(html).toContain('grid-area:side')
  })

  it('puts the cards for everyone before the rules, with and without a login, with their links', () => {
    const everyone = [
      { card: <p>winnaars</p>, id: 'winnaars', label: 'Winnaars' },
      { card: null, id: 'leeg', label: 'Leeg' },
    ]
    const some = { ...cards, everyone }

    expect(orderOf(renderToStaticMarkup(<GameSide cards={some} loggedIn={false} />))).toEqual([
      'in-cijfers',
      'winnaars',
      'spelregels',
    ])
    expect(orderOf(renderToStaticMarkup(<GameSide cards={some} loggedIn />))).toEqual([
      'je-punten',
      'vorige-ronde',
      'stand',
      'meer',
      'winnaars',
      'spelregels',
    ])
    expect(gameSideLinks(some, false).map((link) => link.label)).toEqual(['In cijfers', 'Winnaars', 'Spelregels'])
  })
})
