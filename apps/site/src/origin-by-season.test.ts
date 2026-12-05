import type { CompletenessLevel } from '@fansite/db/squad-completeness'

import { describe, expect, it } from 'vitest'

import type { PersonSeason, SeasonSquad, SquadSources } from './season-squad'

import { originBySeasonOf, type OriginSeason, originSentenceOf, originStoryOf } from './origin-by-season'
import { originFactOf } from './players-more'
import { squadData } from './test-squad'

/** The rows of `getPersonSeasonSources` for seasons per person, all from one source. */
const rowsOf = (seasons: ReadonlyMap<number, readonly string[]>, source: PersonSeason['source'] = 'selectie') =>
  [...seasons].flatMap(([personId, list]) => list.map((season): PersonSeason => ({ personId, season, source })))

/** The completeness of each season with these levels, from the page of the squad, unmarked. */
const completenessOf = (levels: Iterable<readonly [string, CompletenessLevel]>) =>
  new Map(
    [...levels].map(([season, level]): [string, SquadSources] => [
      season,
      { bestSource: 'selectie', level, markedComplete: false },
    ]),
  )

const season = (name: string, foreign: number, known: number, incomplete = false): OriginSeason => ({
  foreign,
  incomplete,
  known,
  season: name,
  share: known === 0 ? undefined : foreign / known,
})

describe('originBySeasonOf', () => {
  // 1990/91: Een (NL), Twee (DK) and Vier without a country. 1991/92: only Dutch players.
  // 1992/93: only foreign players. Vijf was never in a squad and is not counted.
  const seasonsOfPerson = new Map([
    [1, ['1990/91', '1991/92']],
    [2, ['1990/91', '1992/93', '1992/93']],
    [3, ['1991/92']],
    [4, ['1990/91']],
    [6, ['1992/93']],
  ])
  const traits = new Map([
    [1, { country: 'NL' }],
    [2, { country: 'DK' }],
    [3, { country: 'NL' }],
    [5, { country: 'BR' }],
    [6, { country: 'GB-WLS' }],
  ])

  it('counts the players of each squad once, and a player without a country in neither number', () => {
    const { missing, players, seasons } = originBySeasonOf(
      rowsOf(seasonsOfPerson),
      traits,
      completenessOf([
        ['1990/91', 'bijna'],
        ['1991/92', 'compleet'],
        ['1992/93', 'bijna'],
      ]),
    )

    expect(seasons).toEqual([
      { foreign: 1, incomplete: false, known: 2, season: '1990/91', share: 0.5 },
      { foreign: 0, incomplete: false, known: 2, season: '1991/92', share: 0 },
      { foreign: 2, incomplete: false, known: 2, season: '1992/93', share: 1 },
    ])
    expect(players).toBe(5)
    expect(missing).toBe(1)
  })

  it('marks a squad of the levels deels, weinig or onbekend, or without a level, as probably not complete', () => {
    const { seasons } = originBySeasonOf(
      rowsOf(new Map([[1, ['1990/91', '1991/92', '1992/93', '1993/94', '1994/95', '1995/96']]])),
      new Map([[1, { country: 'NL' }]]),
      completenessOf([
        ['1990/91', 'deels'],
        ['1991/92', 'weinig'],
        ['1992/93', 'onbekend'],
        ['1994/95', 'bijna'],
        ['1995/96', 'compleet'],
      ]),
    )

    expect(seasons.map(({ incomplete }) => incomplete)).toEqual([true, true, true, true, false, false])
  })

  it('has no share for a season of which no player has a country', () => {
    const { missing, seasons } = originBySeasonOf(rowsOf(new Map([[1, ['2000/01']]])), new Map(), new Map())

    expect(seasons).toEqual([{ foreign: 0, incomplete: true, known: 0, season: '2000/01', share: undefined }])
    expect(missing).toBe(1)
  })
})

describe('Herkomst door de jaren and the fact in Meer van (#1954)', () => {
  const base = squadData.players[0]!
  // Made-up players: the person, the country and the source of the row.
  const people = { 1: 'NL', 2: 'DK', 3: 'BE', 4: 'SE', 5: null } as const
  const squad = (
    completeness: Pick<SquadSources, 'bestSource' | 'markedComplete'>,
    rows: [keyof typeof people, PersonSeason['source']][],
  ): SeasonSquad => ({
    ...squadData,
    completeness: { ...completeness, level: 'compleet', playerCount: rows.length },
    players: rows.map(([person, source]) => ({
      ...base,
      country: people[person],
      name: `Speler ${person}`,
      source,
      sourceName: `Speler ${person}`,
    })),
  })
  // 2001/02: players from a report next to a better source. 2002/03: the reports are the best
  // source. 2003/04: complete by the mark of the editors, with a player from a report.
  const squads = new Map([
    [
      '2001/02',
      squad({ bestSource: 'selectie', markedComplete: false }, [
        [1, 'selectie'],
        [2, 'selectie'],
        [3, 'verslag'],
        [4, 'verslag'],
      ]),
    ],
    [
      '2002/03',
      squad({ bestSource: 'verslag', markedComplete: false }, [
        [1, 'verslag'],
        [3, 'verslag'],
        [5, 'verslag'],
      ]),
    ],
    [
      '2003/04',
      squad({ bestSource: 'selectie', markedComplete: true }, [
        [2, 'selectie'],
        [4, 'verslag'],
      ]),
    ],
  ])

  it('gives each season the same number of foreign players and players with a country as the fact', () => {
    const rows = [...squads].flatMap(([season, { players }]) =>
      players.map(({ name, source }): PersonSeason => ({ personId: Number(name.slice(-1)), season, source })),
    )
    const completeness = new Map(
      [...squads].map(([season, { completeness }]): [string, SquadSources] => [season, completeness!]),
    )
    const traits = new Map(Object.entries(people).map(([person, country]) => [Number(person), { country }]))
    const { seasons } = originBySeasonOf(rows, traits, completeness)

    expect(seasons.map(({ foreign, known, season }) => [season, { foreign, known }])).toEqual(
      [...squads].map(([season, seasonSquad]) => [season, originFactOf(seasonSquad)]),
    )
    expect(seasons.map(({ foreign, known }) => [foreign, known])).toEqual([
      [1, 2],
      [1, 2],
      [2, 2],
    ])
  })
})

describe('originStoryOf', () => {
  it('tells the first season and the one with the highest share of the complete squads', () => {
    const seasons = [
      season('1990/91', 1, 24),
      season('2000/01', 20, 25, true),
      season('2008/09', 30, 48),
      season('2019/20', 12, 19, true),
      season('2026/27', 14, 29),
    ]

    expect(originStoryOf(seasons).map(({ season }) => season)).toEqual(['1990/91', '2008/09'])
  })

  it('tells the first season alone when no later complete squad has a higher share', () => {
    expect(originStoryOf([season('1990/91', 5, 10), season('1991/92', 2, 10)])).toHaveLength(1)
    expect(originStoryOf([season('1990/91', 5, 10), season('1991/92', 9, 10, true)])).toHaveLength(1)
    expect(originStoryOf([])).toEqual([])
  })
})

describe('originSentenceOf', () => {
  it('gives the numbers of the two seasons as text', () => {
    expect(originSentenceOf([season('1990/91', 1, 24), season('2008/09', 30, 48)])).toBe(
      'Het aandeel buitenlandse spelers in de selectie, per seizoen. In 1990/91 was 1 van de 24 spelers buitenlands, in 2008/09 30 van de 48.',
    )
  })

  it('says geen for a first season without a foreign player, and the first season alone', () => {
    expect(originSentenceOf([season('1990/91', 0, 22)])).toBe(
      'Het aandeel buitenlandse spelers in de selectie, per seizoen. In 1990/91 was geen van de 22 spelers buitenlands.',
    )
  })

  it('says in words that the first season has one player with a country, foreign or not', () => {
    expect(originSentenceOf([season('1990/91', 1, 1), season('2008/09', 30, 48)])).toBe(
      'Het aandeel buitenlandse spelers in de selectie, per seizoen. In 1990/91 was de enige speler met een bekend land buitenlands, in 2008/09 30 van de 48.',
    )
    expect(originSentenceOf([season('1990/91', 0, 1)])).toBe(
      'Het aandeel buitenlandse spelers in de selectie, per seizoen. In 1990/91 was de enige speler met een bekend land niet buitenlands.',
    )
  })
})
