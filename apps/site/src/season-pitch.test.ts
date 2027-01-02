import type { LineUpMatch, RecordedPlayerName, SeasonLineUps } from '@fansite/db/match-records'
import type { Competition } from '@fansite/db/schema'

import { centenaryBookRecordSource, oldSiteRecordSource, wikipediaRecordSource } from '@fansite/db/schema'
import { describe, expect, it } from 'vitest'

import { pitchPlaceNamesOf, placeLabels, seasonPitchFigures } from './season-pitch'

// Made-up players: place 0 is the goalkeeper. A player is a number, his row in `players`.
const eleven = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]

type MadeUp = Partial<Omit<LineUpMatch, 'id' | 'players'>> & { lineUp?: number[] }

/** Line-ups of matches in the order they were played, with a name for each player. */
function lineUpsOf(matches: MadeUp[], known: Record<number, Partial<RecordedPlayerName>> = {}): SeasonLineUps {
  const names = new Map<number, RecordedPlayerName>()
  const found = matches.map(({ lineUp = eleven, ...match }, index): LineUpMatch => {
    const id = index + 1

    return {
      competition: 'Eredivisie',
      formation: '4-2-3-1',
      placesUnknown: false,
      source: null,
      ...match,
      id,
      players: lineUp.map((playerId, place) => {
        const appearance = id * 100 + place

        names.set(appearance, {
          familyName: `Speler${playerId}`,
          familyNamePrefix: null,
          givenName: 'Voor',
          namesakes: [],
          searchTerm: null,
          seasons: ['2026/27'],
          slug: null,
          ...known[playerId],
        })

        return { id: appearance, name: `Voor Speler${playerId}`, playerId }
      }),
    }
  })

  return { matches: found, names }
}

const times = (count: number, match: MadeUp = {}): MadeUp[] => Array.from({ length: count }, () => ({ ...match }))

/** The line-up with another player at one place. */
const with_ = (place: number, player: number) => eleven.map((id, at) => (at === place ? player : id))

const figuresOf = (matches: MadeUp[], choice: Parameters<typeof seasonPitchFigures>[2] = 'all') =>
  seasonPitchFigures(lineUpsOf(matches), '2026/27', choice)

/** The first and the second name of a place, as `surname percentage`. */
const placeOf = (matches: MadeUp[], place: number) => {
  const found = figuresOf(matches)!.pitch!.places[place]!

  return [found.first, found.second].map((player) =>
    player === undefined ? undefined : `${player.name.surname} ${player.percentage}% ${player.starts}`,
  )
}

describe('seasonPitchFigures', () => {
  it('gives each place the share of the matches its most frequent starter began there', () => {
    const matches = [...times(11), ...times(7, { lineUp: with_(7, 12) })]

    expect(placeOf(matches, 7)).toEqual(['Speler8 61% 11', 'Speler12 39% 7'])
    expect(placeOf(matches, 0)).toEqual(['Speler1 100% 18', undefined])
  })

  it('counts a line-up of the centenary book, the first of a line on the left', () => {
    const figures = figuresOf(times(5, { formation: '4-3-3', source: centenaryBookRecordSource }))!

    expect(figures.pitch!.matches).toBe(5)
    // The record holds each line from left to right, so the first of the defence is left.
    expect(placeLabels(figures.pitch!.formation)[1]).toBe('Linksback')
    expect(figures.pitch!.places[1]!.first.name.surname).toBe('Speler2')
  })

  it('shows a second name from 1 in 5 of the matches', () => {
    expect(placeOf([...times(8), ...times(2, { lineUp: with_(0, 12) })], 0)).toEqual([
      'Speler1 80% 8',
      'Speler12 20% 2',
    ])
    expect(placeOf([...times(9), ...times(2, { lineUp: with_(0, 12) })], 0)).toEqual(['Speler1 82% 9', undefined])
  })

  it('puts the player who began there most recently first of two with as many', () => {
    const matches = [...times(3, { lineUp: with_(0, 12) }), ...times(3)]

    expect(placeOf(matches, 0)).toEqual(['Speler1 50% 3', 'Speler12 50% 3'])
    expect(placeOf(matches.toReversed(), 0)).toEqual(['Speler12 50% 3', 'Speler1 50% 3'])
  })

  it('takes the second name of two with as many the one who began there most recently', () => {
    const matches = [...times(4), ...times(2, { lineUp: with_(0, 12) }), ...times(2, { lineUp: with_(0, 13) })]

    expect(placeOf(matches, 0)[1]).toBe('Speler13 25% 2')
  })

  it('counts only the matches in the formation used most', () => {
    const figures = figuresOf([...times(6, { formation: '4-3-3' }), ...times(5, { lineUp: with_(0, 12) })])!

    expect(figures.pitch).toMatchObject({ formation: '4-3-3', matches: 6 })
    expect(figures.line).toBe('2026/27: de 6 wedstrijden in 4-3-3, van de 11 gespeelde.')
    expect(figures.pitch!.places[0]!.second).toBeUndefined()
  })

  it('takes the formation of the latest match of two used as often', () => {
    const matches = [...times(5, { formation: '4-3-3' }), ...times(5, { formation: '4-4-2' })]

    expect(figuresOf(matches)!.pitch!.formation).toBe('4-4-2')
    expect(figuresOf(matches.toReversed())!.pitch!.formation).toBe('4-3-3')
  })

  it.each([
    ['places that are not known, as of TheStatsAPI', { placesUnknown: true }],
    ['a formation the pitch can’t draw', { formation: '4-4' }],
    ['no formation', { formation: null }],
    ['ten players', { lineUp: eleven.slice(1) }],
  ])('leaves out a line-up with %s', (_, match: MadeUp) => {
    const figures = figuresOf([...times(5), { ...match }])!

    expect(figures.pitch!.matches).toBe(5)
    expect(figures.line).toBe('2026/27: 5 wedstrijden met een opstelling, van de 6 gespeelde.')
  })

  it.each(['Wedstrijdverslag VI', oldSiteRecordSource])('counts a line-up with the source %s', (source) => {
    expect(figuresOf(times(5, { source }))!.pitch!.matches).toBe(5)
  })

  it('has no card for a season with fewer than five counted matches', () => {
    expect(figuresOf([...times(4), ...times(3, { placesUnknown: true })])).toBeUndefined()
    // Five in two formations are not five that count.
    expect(figuresOf([...times(4), ...times(4, { formation: '4-3-3' })])).toBeUndefined()
    expect(figuresOf(times(5))).toBeDefined()
  })

  it('has only the line for a chosen competition with fewer than five', () => {
    const matches = [...times(5), ...times(2, { competition: 'KNVB Beker' })]

    expect(figuresOf(matches, 'cup')).toEqual({ line: '2026/27, Beker: 2 wedstrijden.' })
    expect(figuresOf(matches, 'europe')).toEqual({ line: '2026/27, Europa: 0 wedstrijden.' })
    expect(figuresOf(matches, 'league')!.pitch!.matches).toBe(5)
  })

  it.each<[Competition[], string]>([
    [['Eredivisie'], '2026/27: 16 wedstrijden in de Eredivisie.'],
    [['Eerste divisie'], '2026/27: 16 wedstrijden in de Eerste divisie.'],
    [['Eredivisie', 'KNVB Beker'], '2026/27: 18 wedstrijden, 16 in de Eredivisie en 2 in de KNVB Beker.'],
    [
      ['Eredivisie', 'KNVB Beker', 'Play-offs Europa League'],
      '2026/27: 20 wedstrijden, 16 in de Eredivisie, 2 in de KNVB Beker en 2 in de play-offs.',
    ],
  ])('names the matches of %j under the heading', (competitions, line) => {
    const [league, ...others] = competitions
    const matches = [
      ...times(16, { competition: league! }),
      ...others.flatMap((competition) => times(2, { competition })),
    ]

    expect(figuresOf(matches)!.line).toBe(line)
  })

  it('names the chosen competition as the switch does', () => {
    expect(figuresOf(times(16), 'league')!.line).toBe('2026/27, Eredivisie: 16 wedstrijden.')
    expect(figuresOf(times(16, { competition: 'Eerste divisie' }), 'league')!.line).toBe(
      '2026/27, Eerste divisie: 16 wedstrijden.',
    )
    expect(figuresOf([...times(6), { lineUp: [] }], 'league')!.line).toBe(
      '2026/27, Eredivisie: 6 wedstrijden met een opstelling, van de 7 gespeelde.',
    )
    expect(figuresOf([...times(6), { formation: '4-3-3' }], 'league')!.line).toBe(
      '2026/27, Eredivisie: de 6 wedstrijden in 4-2-3-1, van de 7 gespeelde.',
    )
  })

  it('writes one match in the singular', () => {
    expect(figuresOf([...times(5), { competition: 'KNVB Beker' }], 'cup')!.line).toBe('2026/27, Beker: 1 wedstrijd.')
  })

  it('writes a formation with one match without an article', () => {
    const matches: MadeUp[] = [
      ...times(5),
      { competition: 'KNVB Beker', formation: '4-4-2' },
      { competition: 'KNVB Beker', formation: '4-3-3' },
    ]

    expect(figuresOf(matches, 'cup')!.line).toBe('2026/27, Beker: 1 wedstrijd in 4-3-3, van de 2 gespeelde.')
  })

  it('tells two players with the same surname apart as the match pitch does', () => {
    const namesake = { familyName: 'Jansma', namesakes: [{ givenName: 'Bas', seasons: ['2026/27'] }] }
    const figures = seasonPitchFigures(
      lineUpsOf(times(5), {
        1: { ...namesake, givenName: 'Wim' },
        2: { ...namesake, givenName: 'Bas', namesakes: [{ givenName: 'Wim', seasons: ['2026/27'] }] },
      }),
      '2026/27',
      'all',
    )!

    expect(figures.pitch!.places.slice(0, 3).map(({ first }) => first.lead)).toEqual(['W.', 'B.', undefined])
    expect(figures.pitch!.contenders.settled.slice(0, 2).map(({ lead, name }) => [lead, name.surname])).toEqual([
      ['W.', 'Jansma'],
      ['B.', 'Jansma'],
    ])
  })

  it('links a player with a page', () => {
    const figures = seasonPitchFigures(lineUpsOf(times(5), { 1: { slug: 'voor-speler' } }), '2026/27', 'all')!

    expect(figures.pitch!.contenders.settled[0]!.name.href).toBe('/spelers/voor-speler')
  })

  const contendersOf = (matches: MadeUp[]) => figuresOf(matches)!.pitch!.contenders

  it('lists a place where nobody began 75% or more, with everyone who began there', () => {
    const matches = [{ lineUp: with_(0, 13) }, ...times(3, { lineUp: with_(0, 12) }), ...times(8)]
    const { places, settled } = contendersOf(matches)

    expect(places.map(({ label }) => label)).toEqual(['Doelman'])
    expect(places[0]!.players.map(({ name, starts }) => [name.surname, starts])).toEqual([
      ['Speler1', 8],
      ['Speler12', 3],
      ['Speler13', 1],
    ])
    expect(settled.map(({ name }) => name.surname)).toEqual(eleven.slice(1).map((id) => `Speler${id}`))
  })

  it('counts a player who began exactly 75% as settled, and one below it not', () => {
    expect(contendersOf([...times(6), ...times(2, { lineUp: with_(0, 12) })]).places).toEqual([])
    expect(contendersOf([...times(8), ...times(3, { lineUp: with_(0, 12) })]).places).toHaveLength(1)
  })

  it('orders the places and their players as the pitch does', () => {
    const matches = [...times(3, { lineUp: with_(10, 12) }), ...times(3, { lineUp: with_(0, 13) })]
    const { places } = contendersOf(matches)

    expect(places.map(({ label }) => label)).toEqual(['Doelman', 'Spits'])
    // With as many, the one who began there most recently first.
    expect(places[0]!.players.map(({ name }) => name.surname)).toEqual(['Speler13', 'Speler1'])
    expect(places[1]!.players.map(({ name }) => name.surname)).toEqual(['Speler11', 'Speler12'])
  })
})

describe('placeLabels', () => {
  it('names the places of 4-2-3-1', () => {
    expect(placeLabels('4-2-3-1')).toEqual([
      'Doelman',
      'Linksback',
      'Centrale verdediger links',
      'Centrale verdediger rechts',
      'Rechtsback',
      'Verdedigende middenvelder links',
      'Verdedigende middenvelder rechts',
      'Linksbuiten',
      'Aanvallende middenvelder',
      'Rechtsbuiten',
      'Spits',
    ])
  })

  it('names the places of 4-3-3', () => {
    expect(placeLabels('4-3-3').slice(5)).toEqual([
      'Linker middenvelder',
      'Centrale middenvelder',
      'Rechter middenvelder',
      'Linksbuiten',
      'Spits',
      'Rechtsbuiten',
    ])
  })

  it('names the places of another formation by their line and place from the left', () => {
    expect(placeLabels('5-3-2')).toEqual([
      'Doelman',
      'Verdediger 1 van 5',
      'Verdediger 2 van 5',
      'Verdediger 3 van 5',
      'Verdediger 4 van 5',
      'Verdediger 5 van 5',
      'Middenvelder 1 van 3',
      'Middenvelder 2 van 3',
      'Middenvelder 3 van 3',
      'Aanvaller 1 van 2',
      'Aanvaller 2 van 2',
    ])
  })

  it('tells more lines of midfield apart', () => {
    expect(placeLabels('3-2-2-2-1').slice(4)).toEqual([
      'Verdedigende middenvelder 1 van 2',
      'Verdedigende middenvelder 2 van 2',
      'Middenvelder 1 van 2',
      'Middenvelder 2 van 2',
      'Aanvallende middenvelder 1 van 2',
      'Aanvallende middenvelder 2 van 2',
      'Aanvaller',
    ])
  })
})

describe('the line-ups of Wikipedia (#2203)', () => {
  it('count in "Basisspelers per positie", as their lines run from left to right', () => {
    const found = figuresOf(times(5, { formation: '4-3-3', source: wikipediaRecordSource }))

    expect(found?.pitch).toBeDefined()
  })
})

describe('pitchPlaceNamesOf', () => {
  const back = ['Linksback', 'Centrale verdediger', 'Centrale verdediger', 'Rechtsback']
  const three = ['Centrale verdediger', 'Centrale verdediger', 'Centrale verdediger']
  const wide = ['Linker middenvelder', 'Centrale middenvelder', 'Rechter middenvelder']
  const front = ['Linksbuiten', 'Spits', 'Rechtsbuiten']

  it.each([
    ['4-3-3', [...back, ...wide, ...front]],
    [
      '4-2-3-1',
      [
        ...back,
        'Verdedigende middenvelder',
        'Verdedigende middenvelder',
        'Linksbuiten',
        'Aanvallende middenvelder',
        'Rechtsbuiten',
        'Spits',
      ],
    ],
    [
      '3-5-2',
      [
        ...three,
        'Linker middenvelder',
        ...Array(3).fill('Centrale middenvelder'),
        'Rechter middenvelder',
        'Spits',
        'Spits',
      ],
    ],
    ['5-3-2', ['Linksback', ...three, 'Rechtsback', ...wide, 'Spits', 'Spits']],
    [
      '4-4-2',
      [
        ...back,
        'Linker middenvelder',
        'Centrale middenvelder',
        'Centrale middenvelder',
        'Rechter middenvelder',
        'Spits',
        'Spits',
      ],
    ],
    [
      '4-2-2-2',
      [
        ...back,
        'Verdedigende middenvelder',
        'Verdedigende middenvelder',
        'Aanvallende middenvelder',
        'Aanvallende middenvelder',
        'Spits',
        'Spits',
      ],
    ],
    ['4-3-2-1', [...back, ...wide, 'Aanvallende middenvelder', 'Aanvallende middenvelder', 'Spits']],
    [
      '4-1-2-1-2',
      [
        ...back,
        'Verdedigende middenvelder',
        'Centrale middenvelder',
        'Centrale middenvelder',
        'Aanvallende middenvelder',
        'Spits',
        'Spits',
      ],
    ],
    [
      '3-2-2-2-1',
      [
        ...three,
        'Verdedigende middenvelder',
        'Verdedigende middenvelder',
        'Centrale middenvelder',
        'Centrale middenvelder',
        'Aanvallende middenvelder',
        'Aanvallende middenvelder',
        'Spits',
      ],
    ],
  ])('names the places of %s with the same eleven names (#3078)', (formation, names) => {
    expect(pitchPlaceNamesOf(formation)).toEqual(names)
    expect(names).toHaveLength(10)
  })

  it('has no places for a formation with fewer than three lines, or one it cannot read', () => {
    expect(pitchPlaceNamesOf('4-6')).toBeUndefined()
    expect(pitchPlaceNamesOf('onbekend')).toBeUndefined()
  })
})
