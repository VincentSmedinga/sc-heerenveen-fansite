import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { MatchWinnersCard } from './MatchWinnersCard'

// The sentences of the card Matchwinnaars when we know no player who decided a win. The card is
// made up: the count itself is tested with `matchWinnersOf`.

type Winners = Parameters<typeof MatchWinnersCard>[0]['winners']

const noPlayer: Winners = { followed: 0, list: [], ownGoals: 0, players: 0, top: [], wins: 3 }

const textOf = (props: Partial<Parameters<typeof MatchWinnersCard>[0]>, winners: Winners = noPlayer) =>
  renderToStaticMarkup(
    <MatchWinnersCard competition="all" matches={[]} reportHrefs={new Map()} winners={winners} {...props} />,
  )
    .replaceAll(/<[^>]*>/g, ' ')
    .replaceAll(/\s+/g, ' ')
    .trim()

describe('MatchWinnersCard', () => {
  it('has no card for a season without a win', () => {
    expect(textOf({}, { ...noPlayer, wins: 0 })).toBe('')
  })

  it('names the season in the sentence when it is over, and says "dit seizoen" while it runs', () => {
    expect(textOf({ seasonOnImage: '2013/14' })).toContain('Van 2013/14 kennen we geen beslissend doelpunt.')
    expect(textOf({})).toContain('Van dit seizoen kennen we nog geen beslissend doelpunt.')
    expect(textOf({ withSeason: true })).toContain('Van geen enkele zege kennen we het beslissende doelpunt.')
  })

  it('says in how many wins an own goal of the opponent decided, in the singular and the plural', () => {
    expect(textOf({}, { ...noPlayer, ownGoals: 1 })).toContain(
      'Bij 1 zege was een eigen doelpunt van de tegenstander beslissend.',
    )
    expect(textOf({}, { ...noPlayer, ownGoals: 12 })).toContain(
      'Bij 12 zeges was een eigen doelpunt van de tegenstander beslissend.',
    )
  })

  it('says nothing about the data when the list rests on every win and no own goal decided', () => {
    const player = {
      givenName: 'Pier',
      id: 'person:1',
      scorer: { givenName: 'Pier', player: 'Pier Dader', surname: 'Dader' },
    }
    const winners = {
      ...noPlayer,
      list: [],
      players: 3,
      top: [{ id: player.id, position: 1, scorer: player.scorer, times: 3 }],
    }
    const text = textOf({}, winners)

    expect(text).toContain('Dader')
    expect(text).not.toContain('Gebaseerd op')
    expect(text).not.toContain('Toon de wedstrijden')
  })
})
