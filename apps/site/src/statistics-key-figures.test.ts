import type { PublicStandingsRow } from '@fansite/db/queries'

import { describe, expect, it } from 'vitest'

import type { HomeAwayTally } from './matches'

import {
  allSeasonsKeyFigures,
  aroundKeyFigures,
  goalsKeyFigures,
  historyKeyFigures,
  resultsKeyFigures,
  seasonKeyFigures,
  statisticsKeyFigures,
} from './statistics-key-figures'

const row = (
  club: string,
  position: number,
  played = 30,
  competition: PublicStandingsRow['competition'] = 'Eredivisie',
): PublicStandingsRow => ({ club, competition, played, position }) as PublicStandingsRow

const tally = (extra: Partial<HomeAwayTally> = {}): HomeAwayTally => ({
  cleanSheets: 9,
  drawn: 10,
  goalsAgainst: 66,
  goalsFor: 69,
  goalsPerMatch: 1.8,
  lost: 14,
  played: 39,
  points: 55,
  pointsPerMatch: 1.4,
  won: 15,
  ...extra,
})

const league = ['Eredivisie']

const text = (figures: ReturnType<typeof statisticsKeyFigures>) =>
  figures.map(({ figure, label, note }) => `${figure} ${label}, ${note}`)

describe('the key figures of Wedstrijden · Cijfers', () => {
  it('has four figures: the place, the matches, won, drawn and lost, and the goals', () => {
    expect(text(statisticsKeyFigures([row('Ajax', 1), row('sc Heerenveen', 9)], tally(), 'all', league))).toEqual([
      '9e plek, in de Eredivisie',
      '39 wedstrijden, gespeeld in alle competities',
      '15–10–14 gewonnen, gelijk, verloren, in alle competities',
      '69–66 doelpunten, voor en tegen in alle competities',
    ])
  })

  it('says the Eerste divisie for the place in a season in which we played in it', () => {
    const figures = statisticsKeyFigures(
      [row('sc Heerenveen', 2, 30, 'Eerste divisie')],
      tally({ played: 1 }),
      'all',
      league,
    )

    expect(text(figures)[0]).toBe('2e plek, in de Eerste divisie')
  })

  it('names the choice of competition under the three counts, but not under the place', () => {
    const figures = statisticsKeyFigures([row('sc Heerenveen', 9)], tally({ played: 1 }), 'cup', league)

    expect(text(figures)[0]).toBe('9e plek, in de Eredivisie')
    expect(text(figures)[1]).toBe('1 wedstrijd, gespeeld in de Beker')
  })

  it('writes a number of a thousand or more with a point', () => {
    expect(statisticsKeyFigures([], tally({ goalsFor: 2259, played: 1385 }), 'all', league)[0]?.figure).toBe('1.385')
  })

  it('leaves out the place when the table has no row of us, or we have not played', () => {
    expect(statisticsKeyFigures([row('Ajax', 1)], tally(), 'all', league)).toHaveLength(3)
    expect(statisticsKeyFigures([row('sc Heerenveen', 1, 0)], tally(), 'all', league)).toHaveLength(3)
  })

  it('has only the place without a played match, and then no row at all', () => {
    expect(statisticsKeyFigures([row('sc Heerenveen', 9)], tally({ played: 0 }), 'all', league)).toEqual([])
    expect(statisticsKeyFigures([], tally({ played: 0 }), 'all', league)).toEqual([])
  })
})

describe('the key figures of Wedstrijden · Cijfers with all seasons', () => {
  it('has the matches, won, drawn and lost, and the goals, with a point between the thousands', () => {
    expect(
      text(
        allSeasonsKeyFigures(
          tally({ drawn: 358, goalsAgainst: 2075, goalsFor: 2259, lost: 475, played: 1385, won: 552 }),
          'all',
          '1990/91',
          league,
        ),
      ),
    ).toEqual([
      '1.385 wedstrijden, gespeeld in alle competities sinds 1990/91',
      '552–358–475 gewonnen, gelijk, verloren, in alle competities sinds 1990/91',
      '2.259–2.075 doelpunten, voor en tegen in alle competities sinds 1990/91',
    ])
  })

  it.each([
    ['the Eredivisie', ['Eredivisie', 'KNVB Beker'], 'de Eredivisie'],
    ['the Eerste divisie', ['Eerste divisie', 'KNVB Beker'], 'de Eerste divisie'],
    ['both', ['Eredivisie', 'Eerste divisie'], 'de competitie'],
  ])('names the league after the matches counted: %s', (_name, competitions, words) => {
    expect(allSeasonsKeyFigures(tally(), 'league', '1990/91', competitions).map(({ note }) => note)).toEqual([
      `gespeeld in ${words} sinds 1990/91`,
      `in ${words} sinds 1990/91`,
      `voor en tegen in ${words} sinds 1990/91`,
    ])
  })

  it('names the Eerste divisie for a season in it, under the figures of the season', () => {
    const figures = statisticsKeyFigures([], tally(), 'league', ['Eerste divisie', 'KNVB Beker'])

    expect(figures[1]?.note).toBe('in de Eerste divisie')
  })

  it('has no figures without a played match', () => {
    expect(allSeasonsKeyFigures(tally({ played: 0 }), 'all', '1990/91', league)).toEqual([])
  })
})

describe('the key figures of the theme page Resultaten', () => {
  it('has four figures, with the points per match to two decimals and the sign of the goal difference', () => {
    expect(text(resultsKeyFigures(tally({ goalsAgainst: 60, pointsPerMatch: 55 / 39 }), 'league', league))).toEqual([
      '39 wedstrijden, gespeeld in de Eredivisie',
      '15–10–14 gewonnen, gelijk, verloren, in de Eredivisie',
      '1,41 punten per wedstrijd, 3 voor winst en 1 voor gelijk, in de Eredivisie',
      '+9 doelsaldo, 69 voor en 60 tegen in de Eredivisie',
    ])
  })

  it('writes a goal difference of nothing without a sign, and names the first season of all seasons', () => {
    const figures = resultsKeyFigures(tally({ goalsAgainst: 69, played: 1 }), 'all', league, '1990/91')

    expect(text(figures)[0]).toBe('1 wedstrijd, gespeeld in alle competities sinds 1990/91')
    expect(figures.at(-1)?.figure).toBe('0')
  })

  it('has no figures without a played match', () => {
    expect(resultsKeyFigures(tally({ played: 0, pointsPerMatch: undefined }), 'cup', league)).toEqual([])
  })
})

describe('goalsKeyFigures', () => {
  it('has the goals, our goals per match to two decimals and the clean sheets', () => {
    expect(text(goalsKeyFigures(tally({ goalsAgainst: 60 }), 12, 'league', league))).toEqual([
      '69–60 doelpunten, voor en tegen in de Eredivisie',
      '1,77 doelpunten per wedstrijd, door ons in de Eredivisie',
      '12 keer de nul gehouden, in de Eredivisie',
    ])
  })

  it('names the first season of all seasons, and has a figure of no clean sheet', () => {
    const figures = goalsKeyFigures(tally(), 0, 'all', league, '1990/91')

    expect(text(figures)[2]).toBe('0 keer de nul gehouden, in alle competities sinds 1990/91')
  })

  it('has no figures without a played match', () => {
    expect(goalsKeyFigures(tally({ played: 0 }), 0, 'cup', league)).toEqual([])
  })
})

describe('aroundKeyFigures', () => {
  const most = { attendance: 25000, opponent: 'Testdorp FC' }

  it('has the average at home, the home match with the most and the number of referees', () => {
    expect(text(aroundKeyFigures({ average: 22000, most, referees: 19 }, 'all', league))).toEqual([
      '22.000 toeschouwers, gemiddeld thuis in alle competities',
      '25.000 het meest thuis, tegen Testdorp FC, in alle competities',
      '19 scheidsrechters, in alle competities',
    ])
  })

  it('names one referee in the singular, and the first season of all seasons', () => {
    const figures = aroundKeyFigures({ average: undefined, most: undefined, referees: 1 }, 'cup', league, '1990/91')

    expect(text(figures)).toEqual(['1 scheidsrechter, in de Beker sinds 1990/91'])
  })

  it('leaves out a figure without data', () => {
    expect(aroundKeyFigures({ average: undefined, most: undefined, referees: 0 }, 'all', league)).toEqual([])
    expect(text(aroundKeyFigures({ average: 22000, most, referees: 0 }, 'all', league))).toHaveLength(2)
  })
})

describe('the key figures of the theme page Seizoen', () => {
  const ours = (extra: Partial<PublicStandingsRow> = {}): PublicStandingsRow =>
    ({
      club: 'sc Heerenveen',
      competition: 'Eredivisie',
      drawn: 6,
      lost: 19,
      played: 34,
      points: 24,
      pointsDeducted: 0,
      position: 17,
      won: 9,
      ...extra,
    }) as PublicStandingsRow
  const past = { current: false, season: '1990/91' }

  it('has the place, the matches, won, drawn and lost, and the points of our row of the table', () => {
    // The table counts every match of the league, also one we have no result of, and has the
    // points as they were given: 2 for a win in 1990/91.
    expect(text(seasonKeyFigures([row('Ajax', 1), ours()], tally(), 'Eredivisie', past))).toEqual([
      '17e plek in de Eredivisie, in de eindstand',
      '34 wedstrijden in de Eredivisie, gespeeld in 1990/91',
      '9–6–19 gewonnen, gelijk, verloren, in de Eredivisie',
      '24 punten, in de Eredivisie',
    ])
  })

  it('says that the place is that of the table of now in the current season', () => {
    const figures = seasonKeyFigures([ours()], tally(), 'Eredivisie', { current: true, season: '2026/27' })

    expect(text(figures).slice(0, 2)).toEqual([
      '17e plek in de Eredivisie, in de stand',
      '34 wedstrijden in de Eredivisie, gespeeld dit seizoen',
    ])
  })

  it('names the Eerste divisie in the labels of the place and the matches in such a season', () => {
    const figures = seasonKeyFigures([ours({ competition: 'Eerste divisie', played: 1 })], tally(), 'Eredivisie', past)

    expect(figures.slice(0, 2).map(({ label }) => label)).toEqual([
      'plek in de Eerste divisie',
      'wedstrijd in de Eerste divisie',
    ])
  })

  it('says how many points were taken off', () => {
    const figures = seasonKeyFigures([ours({ points: 1, pointsDeducted: 2 })], tally(), 'Eredivisie', past)

    expect(text(figures)[3]).toBe('1 punt, in de Eredivisie, na 2 punten aftrek')
  })

  it('counts the results of the league, 3 points for a win and no place, without a row of ours with a match', () => {
    for (const standings of [[], [row('Ajax', 1)], [ours({ played: 0 })]]) {
      expect(text(seasonKeyFigures(standings, tally(), 'Eerste divisie', past))).toEqual([
        '39 wedstrijden in de Eerste divisie, gespeeld in 1990/91',
        '15–10–14 gewonnen, gelijk, verloren, in de Eerste divisie',
        '55 punten, in de Eerste divisie',
      ])
    }
  })

  it('has no figures without a row and without a played match of the league', () => {
    expect(seasonKeyFigures([], tally({ played: 0 }), 'Eredivisie', past)).toEqual([])
  })
})

describe('the key figures of the theme page Historie', () => {
  it('has the seasons since the first, then the matches, won, drawn and lost, and the goals', () => {
    expect(text(historyKeyFigures(37, tally(), 'all', '1990/91', league))).toEqual([
      '37 seizoenen sinds 1990/91, met een wedstrijd in alle competities',
      '39 wedstrijden, gespeeld in alle competities sinds 1990/91',
      '15–10–14 gewonnen, gelijk, verloren, in alle competities sinds 1990/91',
      '69–66 doelpunten, voor en tegen in alle competities sinds 1990/91',
    ])
  })

  it('names the choice of competition, and one season in the singular', () => {
    expect(text(historyKeyFigures(1, tally(), 'europe', '1990/91', league))[0]).toBe(
      '1 seizoen sinds 1990/91, met een wedstrijd in Europa',
    )
  })

  it('has no figures without a played match', () => {
    expect(historyKeyFigures(0, tally({ played: 0 }), 'all', '1990/91', league)).toEqual([])
  })
})
