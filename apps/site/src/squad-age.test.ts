import type { CompletenessLevel } from '@fansite/db/squad-completeness'

import { describe, expect, it } from 'vitest'

import type { PersonSeason, SquadSources } from './season-squad'

import {
  ageOnFirstSeptember,
  ageScaleOf,
  squadAgeOf,
  type SquadAgeSeason,
  squadAgeSentenceOf,
  squadAgeStoryOf,
} from './squad-age'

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

const season = (name: string, average: number | undefined, incomplete = false): SquadAgeSeason => ({
  average,
  incomplete,
  known: average === undefined ? 0 : 20,
  players: 24,
  season: name,
})

describe('ageOnFirstSeptember', () => {
  it('gives the days since the birth on 1 September of the first year, divided by 365,2425', () => {
    // 1 September 1970 to 1 September 1990: 7.305 days.
    expect(ageOnFirstSeptember('1970-09-01', '1990/91')).toBeCloseTo(7305 / 365.2425, 10)
    expect(ageOnFirstSeptember('2000-03-01', '2026/27')).toBeCloseTo(26.5, 1)
  })
})

describe('squadAgeOf', () => {
  // Made-up persons. 1990/91: Een, Twee and Zes with a full birth date. 1991/92: Een, Zes and
  // Zeven, and Drie with only a year, so none of the persons' birth dates holds him. 1992/93:
  // Drie again, and Vier without a birth date. Vijf has a birth date but was never in a squad.
  const seasonsOfPerson = new Map([
    [1, ['1990/91', '1991/92']],
    [2, ['1990/91', '1990/91']],
    [3, ['1991/92', '1992/93']],
    [4, ['1992/93']],
    [6, ['1990/91', '1991/92']],
    [7, ['1991/92']],
  ])
  const births = new Map([
    [1, '1970-09-01'],
    [2, '1966-09-01'],
    [5, '1980-01-01'],
    [6, '1968-09-01'],
    [7, '1972-09-01'],
  ])
  const levels = completenessOf([
    ['1990/91', 'compleet'],
    ['1991/92', 'bijna'],
    ['1992/93', 'deels'],
  ])

  it('averages the age on 1 September of the players with a full birth date, each player once', () => {
    const [first] = squadAgeOf(rowsOf(seasonsOfPerson), births, levels).seasons

    // 20, 24 and 22 years to the day.
    expect(first?.average).toBe(22)
    expect(first).toMatchObject({ incomplete: false, known: 3, players: 3, season: '1990/91' })
  })

  it('leaves a player with only a year of birth out of the average, but counts him in the squad', () => {
    const [, second] = squadAgeOf(rowsOf(seasonsOfPerson), births, levels).seasons

    // 21, 23 and 19 years.
    expect(second?.average).toBe(21)
    expect(second).toMatchObject({ known: 3, players: 4, season: '1991/92' })
  })

  it('has no age for a season without a birth date, and counts each player without one once', () => {
    const { missing, players, seasons } = squadAgeOf(rowsOf(seasonsOfPerson), births, levels)

    expect(seasons[2]).toEqual({ average: undefined, incomplete: true, known: 0, players: 2, season: '1992/93' })
    // Drie is in two squads and counts once, as a player of a squad does in the line of data.
    expect(players).toBe(6)
    expect(missing).toBe(2)
  })

  it('has no age for a season with fewer than three known birth dates, so no age points to a player', () => {
    const squad = (count: number) => new Map(Array.from({ length: count }, (_, index) => [index, ['1990/91']]))
    const born = new Map(Array.from({ length: 3 }, (_, index) => [index, '1970-09-01']))

    for (const count of [1, 2]) {
      expect(squadAgeOf(rowsOf(squad(count)), born, new Map()).seasons[0]).toMatchObject({
        average: undefined,
        known: count,
      })
    }
    expect(squadAgeOf(rowsOf(squad(3)), born, new Map()).seasons[0]).toMatchObject({ average: 20, known: 3 })
  })

  it('rounds the average to one decimal, so no age to the day reaches the page', () => {
    const born = '1970-01-15'
    const [only] = squadAgeOf(
      rowsOf(new Map([1, 2, 3].map((person) => [person, ['1990/91']]))),
      new Map([1, 2, 3].map((person) => [person, born])),
      new Map(),
    ).seasons

    expect(ageOnFirstSeptember(born, '1990/91')).not.toBe(20.6)
    expect(ageOnFirstSeptember(born, '1990/91')).toBeCloseTo(20.6, 1)
    expect(only?.average).toBe(20.6)
  })

  it('leaves out the players from the records when a better source has the season, as Spelers does (#1954)', () => {
    const rows: PersonSeason[] = [
      ...rowsOf(new Map([1, 2, 3].map((person) => [person, ['1990/91', '1991/92']]))),
      { personId: 4, season: '1990/91', source: 'wedstrijdgegevens' },
      { personId: 5, season: '1990/91', source: 'wedstrijdgegevens' },
      { personId: 4, season: '1991/92', source: 'wedstrijdgegevens' },
    ]
    const born = new Map([1, 2, 3, 4].map((person) => [person, `${1969 + person}-09-01`]))
    const { missing, players, seasons } = squadAgeOf(
      rows,
      born,
      new Map([
        ['1990/91', { bestSource: 'selectie', level: 'compleet', markedComplete: false }],
        ['1991/92', { bestSource: 'wedstrijdgegevens', level: 'deels', markedComplete: false }],
      ]),
    )

    // 1990/91: Een, Twee and Drie (20, 19 and 18). 1991/92 has the records as its best source,
    // so Vier counts too (21, 20, 19 and 18); Vijf is in no squad that the card counts.
    expect(seasons).toEqual([
      { average: 19, incomplete: false, known: 3, players: 3, season: '1990/91' },
      { average: 19.5, incomplete: true, known: 4, players: 4, season: '1991/92' },
    ])
    expect(players).toBe(4)
    expect(missing).toBe(0)
  })

  it('marks a squad of the levels deels, weinig or onbekend, or without a level, as probably not complete', () => {
    const { seasons } = squadAgeOf(
      rowsOf(new Map([[1, ['1990/91', '1991/92', '1992/93', '1993/94', '1994/95', '1995/96']]])),
      new Map([[1, '1970-01-01']]),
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
})

describe('squadAgeStoryOf', () => {
  it('tells the first season and the youngest of the complete squads', () => {
    const seasons = [
      season('1990/91', 24.3),
      season('2000/01', 21, true),
      season('2014/15', 21.7),
      season('2019/20', 20, true),
      season('2026/27', 23.6),
    ]

    expect(squadAgeStoryOf(seasons).map(({ season }) => season)).toEqual(['1990/91', '2014/15'])
  })

  it('starts at the first season with an age', () => {
    expect(squadAgeStoryOf([season('1989/90', undefined), season('1990/91', 24)]).map(({ season }) => season)).toEqual([
      '1990/91',
    ])
  })

  it('tells the first season alone when no complete squad is younger', () => {
    expect(squadAgeStoryOf([season('1990/91', 23.4), season('1991/92', 23.4)])).toHaveLength(1)
    expect(squadAgeStoryOf([season('1990/91', 23), season('1991/92', 25)])).toHaveLength(1)
    expect(squadAgeStoryOf([season('1990/91', 23), season('1991/92', 21, true)])).toHaveLength(1)
    expect(squadAgeStoryOf([season('1990/91', undefined)])).toEqual([])
  })
})

describe('squadAgeSentenceOf', () => {
  it('gives the ages of the two seasons as text, on one decimal', () => {
    expect(squadAgeSentenceOf([season('1990/91', 24.3), season('2014/15', 21.7)])).toBe(
      'De gemiddelde leeftijd op 1 september, per seizoen. 24,3 jaar in 1990/91, 21,7 in 2014/15.',
    )
  })

  it('gives the first season alone', () => {
    expect(squadAgeSentenceOf([season('1990/91', 24)])).toBe(
      'De gemiddelde leeftijd op 1 september, per seizoen. 24,0 jaar in 1990/91.',
    )
  })
})

describe('ageScaleOf', () => {
  it('starts at the whole year under the lowest and ends at the one above the highest', () => {
    expect(ageScaleOf([24.3, 21.7, 23])).toEqual({ max: 25, min: 21, ticks: [21, 22, 23, 24, 25] })
  })

  it('leaves room under and over an average on a whole year', () => {
    expect(ageScaleOf([22])).toEqual({ max: 23, min: 21, ticks: [21, 22, 23] })
  })

  it('numbers every second year where every year would not fit, and ends on a number', () => {
    expect(ageScaleOf([19.5, 27.5])).toEqual({ max: 29, min: 19, ticks: [19, 21, 23, 25, 27, 29] })
    expect(ageScaleOf([20.5, 26.5])).toEqual({ max: 28, min: 20, ticks: [20, 22, 24, 26, 28] })
  })
})
