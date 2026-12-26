import type { PublicStandingsRow } from '@fansite/db/queries'

import { describe, expect, it } from 'vitest'

import type { CompetitionTally } from './competitionTally'
import type { CountryTally } from './countryTally'
import type { HomeAwayTally } from './matches'
import type { PlayerGoals } from './player-goals'
import type { PointsCount } from './points'

import { goalkeeperRows } from './report-figures'
import {
  allSeasonsKeyFigures,
  aroundKeyFigures,
  cupKeyFigures,
  europeKeyFigures,
  goalsKeyFigures,
  historyKeyFigures,
  playerGoalsKeyFigures,
  playerHistoryKeyFigures,
  playerPlayingTimeKeyFigures,
  resultsKeyFigures,
  seasonKeyFigures,
} from './statistics-key-figures'
import { reportPlayer, reportPlayers } from './test-report-figures'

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

const text = (figures: ReturnType<typeof allSeasonsKeyFigures>) =>
  figures.map(({ figure, label, note }) => `${figure} ${label}, ${note}`)

describe('allSeasonsKeyFigures', () => {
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
    const figures = resultsKeyFigures(tally({ goalsAgainst: 69, played: 1 }), 'all', league, { since: '1990/91' })

    expect(text(figures)[0]).toBe('1 wedstrijd, gespeeld in alle competities sinds 1990/91')
    expect(figures.at(-1)?.figure).toBe('0')
  })

  it('says how the points per match count: two for a win, or three also until 1994/95', () => {
    const rule = (points: PointsCount) => text(resultsKeyFigures(tally(), 'league', league, { points }))[2]

    expect(rule({ perWin: 2 })).toBe('1,40 punten per wedstrijd, 2 voor winst en 1 voor gelijk, in de Eredivisie')
    expect(rule({ includesTwoPointSeasons: true, perWin: 3 })).toBe(
      '1,40 punten per wedstrijd, 3 voor winst en 1 voor gelijk, ook tot en met 1994/95, in de Eredivisie',
    )
    expect(rule({ includesTwoPointSeasons: false, perWin: 3 })).toBe(
      '1,40 punten per wedstrijd, 3 voor winst en 1 voor gelijk, in de Eredivisie',
    )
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
      '19 scheidsrechters, in alle competities',
      '22.000 toeschouwers, gemiddeld thuis in alle competities',
      '25.000 het meest thuis, tegen Testdorp FC, in alle competities',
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
      '24 punten, Met 3 voor winst: 33, in de Eredivisie',
    ])
  })

  it('says the points with 3 for a win until 1994/95, and nothing about it from 1995/96 on', () => {
    const points = (season: string) =>
      text(seasonKeyFigures([ours()], tally(), 'Eredivisie', { current: false, season }))[3]

    expect(points('1994/95')).toBe('24 punten, Met 3 voor winst: 33, in de Eredivisie')
    expect(points('1995/96')).toBe('24 punten, in de Eredivisie')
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

  it('says how many points were taken off, also from the points with 3 for a win', () => {
    const figures = seasonKeyFigures([ours({ points: 1, pointsDeducted: 2 })], tally(), 'Eredivisie', past)

    // 9 wins and 6 draws: 33 points with 3 for a win, less the 2 taken off.
    expect(text(figures)[3]).toBe('1 punt, Met 3 voor winst: 31, in de Eredivisie, na 2 punten aftrek')
  })

  it('counts the results of the league with the points of the season and no place, without a row of ours with a match', () => {
    for (const standings of [[], [row('Ajax', 1)], [ours({ played: 0 })]]) {
      // 15 wins and 10 draws: 40 points with two for a win, and 55 with three.
      expect(text(seasonKeyFigures(standings, tally(), 'Eerste divisie', past))).toEqual([
        '39 wedstrijden in de Eerste divisie, gespeeld in 1990/91',
        '15–10–14 gewonnen, gelijk, verloren, in de Eerste divisie',
        '40 punten, Met 3 voor winst: 55, in de Eerste divisie',
      ])
      expect(
        text(seasonKeyFigures(standings, tally(), 'Eerste divisie', { current: false, season: '1995/96' }))[2],
      ).toBe('55 punten, in de Eerste divisie')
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

describe('cupKeyFigures', () => {
  const competition = (value: CompetitionTally['value'], played: number) => ({ played, value }) as CompetitionTally

  it('has the cup matches and the cup wins, with a point between the thousands', () => {
    expect(
      text(
        cupKeyFigures(
          { competitions: [competition('eredivisie', 1200), competition('knvb-beker', 1110)], cupWins: 1 },
          '1990/91',
        ),
      ),
    ).toEqual([
      '1.110 wedstrijden in de beker, gespeeld sinds 1990/91',
      '1 keer de beker gewonnen, de gewonnen finales die we kennen sinds 1990/91',
    ])
  })

  it('says one match in the singular, and that we never won the cup', () => {
    expect(text(cupKeyFigures({ competitions: [competition('knvb-beker', 1)], cupWins: 0 }, '1990/91'))).toEqual([
      '1 wedstrijd in de beker, gespeeld sinds 1990/91',
      '0 keer de beker gewonnen, de gewonnen finales die we kennen sinds 1990/91',
    ])
  })

  it('has no figures without a match in the cup', () => {
    expect(cupKeyFigures({ competitions: [competition('eredivisie', 34)], cupWins: 0 }, '1990/91')).toEqual([])
  })
})

describe('europeKeyFigures', () => {
  const country = (code: null | string, played: number) => ({ country: code, played }) as CountryTally

  it('has the European matches and the countries', () => {
    expect(text(europeKeyFigures([country('DE', 6), country('GB', 4), country(null, 1)], '1990/91'))).toEqual([
      '11 wedstrijden in Europa, gespeeld sinds 1990/91',
      '2 landen, van onze Europese tegenstanders sinds 1990/91',
    ])
  })

  it('says one match and one country in the singular', () => {
    expect(text(europeKeyFigures([country('DE', 1)], '1990/91'))).toEqual([
      '1 wedstrijd in Europa, gespeeld sinds 1990/91',
      '1 land, van onze Europese tegenstanders sinds 1990/91',
    ])
  })

  it('has no figures without a European match, and leaves out the countries when we know none', () => {
    expect(europeKeyFigures([], '1990/91')).toEqual([])
    expect(text(europeKeyFigures([country(null, 2)], '1990/91'))).toEqual([
      '2 wedstrijden in Europa, gespeeld sinds 1990/91',
    ])
  })
})

describe('playerGoalsKeyFigures', () => {
  const goals = (extra: Partial<PlayerGoals> = {}): PlayerGoals => ({
    allGoals: extra.goals ?? 2123,
    goals: 2123,
    known: 1385,
    ownGoalsAgainst: 42,
    ownGoalsFor: 43,
    penalties: 129,
    played: 1385,
    scorers: 239,
    ...extra,
  })

  it('has the goals of the players, the people who scored, the penalties and the own goals, with how many were for and against us', () => {
    expect(text(playerGoalsKeyFigures(goals(), 'all', league, '1990/91'))).toEqual([
      '2.123 doelpunten van spelers, in alle competities sinds 1990/91',
      '239 spelers scoorden, in alle competities sinds 1990/91',
      '129 strafschoppen benut, in alle competities sinds 1990/91',
      '85 eigen doelpunten, 43 voor ons, 42 tegen ons',
    ])
  })

  it('names the choice of competition, and has no season in the scope of a page of one season', () => {
    expect(text(playerGoalsKeyFigures(goals({ goals: 65 }), 'league', league))[0]).toBe(
      '65 doelpunten van spelers, in de Eredivisie',
    )
  })

  it('says one in the singular', () => {
    expect(
      text(
        playerGoalsKeyFigures(
          goals({ goals: 1, ownGoalsAgainst: 0, ownGoalsFor: 1, penalties: 1, scorers: 1 }),
          'all',
          league,
        ),
      ),
    ).toEqual([
      '1 doelpunt van spelers, in alle competities',
      '1 speler scoorde, in alle competities',
      '1 strafschop benut, in alle competities',
      '1 eigen doelpunt, 1 voor ons, 0 tegen ons',
    ])
  })

  it('has no figures without a played match', () => {
    expect(playerGoalsKeyFigures(goals({ played: 0 }), 'all', league)).toEqual([])
  })

  describe('with the figures of the match reports (#2311)', () => {
    it('has the goals with an assist in place of the penalties, and says from how many matches', () => {
      // The made-up players have 10 assists.
      expect(
        text(
          playerGoalsKeyFigures(goals(), 'league', league, undefined, { known: 7, played: 35, players: reportPlayers }),
        ),
      ).toEqual([
        '2.123 doelpunten van spelers, in de Eredivisie',
        '239 spelers scoorden, in de Eredivisie',
        '10 doelpunten met een assist, in de Eredivisie, uit 7 van 35 wedstrijden met een opstelling',
        '85 eigen doelpunten, 43 voor ons, 42 tegen ons',
      ])
    })

    it('says one in the singular', () => {
      const [player] = reportPlayers

      expect(
        text(
          playerGoalsKeyFigures(goals(), 'all', league, undefined, {
            known: 1,
            played: 1,
            players: [{ ...player!, assists: 1 }],
          }),
        )[2],
      ).toBe('1 doelpunt met een assist, in alle competities, uit 1 van 1 wedstrijd met een opstelling')
    })

    it('keeps the penalties without a report, without an assist in the reports, and without reports at all', () => {
      const penalties = '129 strafschoppen benut, in alle competities'
      const noAssists = reportPlayers.map((player) => ({ ...player, assists: 0 }))

      expect(
        text(playerGoalsKeyFigures(goals(), 'all', league, undefined, { known: 0, played: 35, players: [] }))[2],
      ).toBe(penalties)
      expect(
        text(playerGoalsKeyFigures(goals(), 'all', league, undefined, { known: 7, played: 35, players: noAssists }))[2],
      ).toBe(penalties)
      expect(text(playerGoalsKeyFigures(goals(), 'all', league))[2]).toBe(penalties)
    })
  })
})

describe('playerPlayingTimeKeyFigures', () => {
  const keeper = (id: number, cleanSheets: number) =>
    reportPlayer(id, `Doelman ${id}`, { cleanSheets, matches: 5, minutes: 450, personLine: 'doelman' })

  it('has the players who played, the clean sheets, the cards and how many matches have a report', () => {
    // The made-up players have 5 yellow and 2 red cards: a yellow-red card is both. A field
    // player's clean sheets are not counted, the goalkeepers' are (the made-up ones have 4).
    const players = [...reportPlayers, reportPlayer(9, 'Veld Speler', { cleanSheets: 4, personLine: 'verdediger' })]

    expect(text(playerPlayingTimeKeyFigures({ known: 7, played: 35, players }, 'all', league))).toEqual([
      '4 spelers gespeeld, in alle competities',
      '4 keer de nul gehouden, in alle competities',
      '7 kaarten: 5 geel, 2 rood, in alle competities',
      '7 van 35 wedstrijden met een opstelling, in alle competities',
    ])
  })

  it('counts the clean sheets as the card Doelmannen does, with two goalkeepers in a season', () => {
    const players = [keeper(1, 4), keeper(2, 3), reportPlayer(3, 'Veld Speler', { cleanSheets: 5 })]
    const figures = { known: 8, played: 10, players }
    const sheets = goalkeeperRows(players).reduce((total, row) => total + row.cleanSheets, 0)

    expect(sheets).toBe(7)
    expect(text(playerPlayingTimeKeyFigures(figures, 'league', league))[1]).toBe(
      '7 keer de nul gehouden, in de Eredivisie',
    )
  })

  it('says 0 and 1 the same way, and counts a season with no goalkeeper as 0', () => {
    const one = text(playerPlayingTimeKeyFigures({ known: 1, played: 1, players: [keeper(1, 1)] }, 'all', league))

    expect(one[1]).toBe('1 keer de nul gehouden, in alle competities')
    expect(text(playerPlayingTimeKeyFigures({ known: 1, played: 1, players: [] }, 'all', league))[1]).toBe(
      '0 keer de nul gehouden, in alle competities',
    )
  })

  it('names the choice of competition and says one in the singular', () => {
    const [player] = reportPlayers

    expect(
      text(
        playerPlayingTimeKeyFigures(
          {
            known: 1,
            played: 1,
            players: [{ ...player!, redCards: 0, yellowCards: 1, yellowRedCards: 0 }],
          },
          'league',
          league,
        ),
      ),
    ).toEqual([
      '1 speler gespeeld, in de Eredivisie',
      '0 keer de nul gehouden, in de Eredivisie',
      '1 kaart: 1 geel, 0 rood, in de Eredivisie',
      '1 van 1 wedstrijd met een opstelling, in de Eredivisie',
    ])
  })

  it('keeps only how many matches have a report when none of them has', () => {
    expect(text(playerPlayingTimeKeyFigures({ known: 0, played: 5, players: [] }, 'cup', league))).toEqual([
      '0 van 5 wedstrijden met een opstelling, in de Beker',
    ])
  })

  it('has no figures without a played match', () => {
    expect(playerPlayingTimeKeyFigures({ known: 0, played: 0, players: [] }, 'all', league)).toEqual([])
  })
})

describe('playerHistoryKeyFigures', () => {
  it('has the players since the first season, the seasons, the countries and the longest stay', () => {
    expect(
      text(playerHistoryKeyFigures({ countries: 56, longest: 11, players: 471, seasons: 37, since: '1990/91' })),
    ).toEqual([
      '471 spelers sinds 1990/91, in de selectie van een seizoen',
      '37 seizoenen, met een selectie',
      '56 landen, waar de spelers vandaan komen',
      '11 seizoenen: de langste tijd bij de club, van één speler',
    ])
  })

  it('leaves out the countries when we know none, as a zero would say that nobody came from anywhere', () => {
    expect(
      text(playerHistoryKeyFigures({ countries: 0, longest: 2, players: 5, seasons: 3, since: '1990/91' })),
    ).toEqual([
      '5 spelers sinds 1990/91, in de selectie van een seizoen',
      '3 seizoenen, met een selectie',
      '2 seizoenen: de langste tijd bij de club, van één speler',
    ])
  })

  it('uses the singular for one', () => {
    expect(
      text(playerHistoryKeyFigures({ countries: 1, longest: 1, players: 1, seasons: 1, since: '2026/27' })),
    ).toEqual([
      '1 speler sinds 2026/27, in de selectie van een seizoen',
      '1 seizoen, met een selectie',
      '1 land, waar de spelers vandaan komen',
      '1 seizoen: de langste tijd bij de club, van één speler',
    ])
  })

  it('has no figures without a player', () => {
    expect(playerHistoryKeyFigures({ countries: 0, longest: 0, players: 0, seasons: 0, since: '1990/91' })).toEqual([])
  })
})

describe('playerGoalsKeyFigures of totals we know only part of (#2610)', () => {
  const goals: PlayerGoals = {
    allGoals: 104,
    goals: 16,
    known: 4,
    ownGoalsAgainst: 0,
    ownGoalsFor: 0,
    penalties: 2,
    played: 34,
    scorers: 9,
  }
  const reports = (assists: number, without = 0) => ({
    known: 34,
    played: 34,
    players: [
      reportPlayer(1, 'Pier Proef', { assists, goals: 52 + without, goalsWithoutAssist: without, penalties: 2 }),
    ],
  })
  const figures = (figure: ReturnType<typeof reports>, whole = figure) =>
    playerGoalsKeyFigures(goals, 'all', ['Eredivisie'], undefined, figure, whole)

  it('says out of how many goals the goals of the players are', () => {
    expect(figures(reports(6))[0]).toMatchObject({ figure: '16 van de 104', label: 'doelpunten van spelers' })
    expect(playerGoalsKeyFigures({ ...goals, goals: 104 }, 'all', [])[0]!.figure).toBe('104')
  })

  it('counts the assists out of the goals that can have one, under the limit', () => {
    expect(figures(reports(6))[2]).toEqual({
      figure: '6 van de 50',
      label: 'doelpunten met een assist',
      note: 'zonder strafschoppen, in alle competities, uit 34 van 34 wedstrijden met een opstelling',
    })
    expect(figures(reports(6, 3))[2]!.note).toMatch(/^van de doelpunten die een assist kunnen hebben, /)
  })

  it('has only the number at exactly 70% and above, and judges on the whole season', () => {
    expect(figures(reports(35))[2]!.figure).toBe('35')
    expect(figures(reports(34))[2]!.figure).toBe('34 van de 50')
    // The choice has every assist, the season does not.
    expect(figures(reports(50), reports(6))[2]!.figure).toBe('50 van de 50')
    expect(figures(reports(6), reports(35))[2]!.figure).toBe('6')
  })
})
