import type { ReactElement } from 'react'

import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import type { PlayerRecords } from './all-time-players'

import { PlayerRecordsCard } from './AllTimePlayersCards'
import { penaltiesSentence } from './PlayerGoalsCards'

// The sentence of the card Strafschoppen keeps a zero as a number and puts one goal in words.

describe('penaltiesSentence', () => {
  it('says how many goals were a penalty, with the share', () => {
    expect(penaltiesSentence(3, 65)).toBe('3 van de 65 doelpunten waren strafschoppen (5%)')
    expect(penaltiesSentence(129, 2123)).toBe('129 van de 2.123 doelpunten waren strafschoppen (6%)')
  })

  it('says "waren strafschoppen" of more than one and "was een strafschop" of one (issue 2667)', () => {
    expect(penaltiesSentence(6, 100)).toBe('6 van de 100 doelpunten waren strafschoppen (6%)')
    expect(penaltiesSentence(1, 100)).toBe('1 van de 100 doelpunten was een strafschop (1%)')
  })

  it('keeps a zero as a number', () => {
    expect(penaltiesSentence(0, 65)).toBe('0 van de 65 doelpunten waren strafschoppen (0%)')
  })

  it('says "minder dan 1" for a share that rounds to nothing, so a penalty never looks like none', () => {
    expect(penaltiesSentence(1, 2123)).toBe('1 van de 2.123 doelpunten was een strafschop (minder dan 1%)')
  })

  it('puts a season with one goal in words', () => {
    expect(penaltiesSentence(1, 1)).toBe('Ons enige doelpunt was een strafschop')
    expect(penaltiesSentence(0, 1)).toBe('Ons enige doelpunt was geen strafschop')
  })
})

describe('PlayerRecordsCard', () => {
  const card = (seasonOnImage?: string) =>
    PlayerRecordsCard({
      competition: 'all',
      matches: [],
      records: {},
      reportHrefs: new Map(),
      seasonHref: () => undefined,
      seasonOnImage,
    }) as ReactElement<{
      shareable?: { season?: string }
    }>

  it('puts the season of a season that is over on the image, and none for the current season', () => {
    expect(card('2025/26').props.shareable?.season).toBe('2025/26')
    expect(card().props.shareable?.season).toBeUndefined()
  })

  const match = (round: string, date: string, opponent: string) => ({
    competition: 'Eredivisie',
    date,
    extraTime: false,
    goalsAgainst: 1,
    goalsFor: 3,
    home: false,
    neutral: false,
    opponent,
    penaltiesAgainst: null,
    penaltiesFor: null,
    round,
    season: '1993/94',
  })
  const entry = (id: string, surname: string, where?: ReturnType<typeof match>) => ({
    id,
    ...(where === undefined ? {} : { match: where }),
    scorer: { givenName: 'Test', href: `/spelers/${id}`, player: `Test ${surname}`, surname },
    season: '1999/00',
  })
  const records: PlayerRecords = {
    fastest: { entries: [entry('a', 'Speler', match('2', '1994-03-12', 'Testclub'))], value: 1 },
    mostInSeason: { entries: [entry('b', 'Veld')], value: 31 },
    youngest: {
      entries: [{ ...entry('a', 'Speler', match('1', '1993-08-15', 'Proefclub')), age: { days: 1, years: 16 } }],
      value: 0,
    },
  }
  const html = renderToStaticMarkup(
    <PlayerRecordsCard
      competition="league"
      matches={[]}
      records={records}
      reportHrefs={new Map([['1993/94|Eredivisie|1', '/wedstrijden/x']])}
      seasonHref={(season) => `/spelers/doelpunten/${season.replace('/', '-')}`}
    />,
  )
  // The text of each definition: the figure, its word and the players, without tags.
  const definitions = [...html.matchAll(/<dd>(.*?)<\/dd>/g)].map(([, inner = '']) => inner)
  const text = (inner: string) => inner.replace(/<[^>]+>/g, '')

  it('shows each figure with its word, a season record with its season and a match with its day', () => {
    expect(definitions.map(text)).toEqual([
      '31 doelpuntenTest VeldDoelpunten van seizoen 1999/00',
      '16 jaar en 1 dagTest SpelerProefclub uit 1–3, 1 tegen 3, gewonnen15 aug 1993',
      '1’minuut 1 Test SpelerTestclub uit 1–3, 1 tegen 3, gewonnen12 mrt 1994',
    ])
  })

  it('links the match and the season when they have a page, and never the player', () => {
    const links = [...html.matchAll(/<a [^>]*href="([^"#][^"]*)"[^>]*>(.*?)<\/a>/g)].map(([, href, words = '']) => [
      text(words),
      href,
    ])

    expect(links).toEqual([
      ['Doelpunten van seizoen 1999/00', '/spelers/doelpunten/1999-00'],
      ['Proefclub uit 1–3, 1 tegen 3, gewonnen', '/wedstrijden/x'],
      ['Naar de records van wedstrijden', '/wedstrijden/records?competitie=eredivisie#uitschieters'],
    ])
  })
})
