import type { PublicLeagueResult, PublicMatch, PublicStandingsRow } from '@fansite/db/queries'

import { competitions } from '@fansite/db/schema'
import { describe, expect, it } from 'vitest'

import type { CompetitionChoice } from './competition'

import {
  type AllMatch,
  attendanceBySeasonOf,
  attendanceOf,
  attendanceRecordsOf,
  cleanSheetsOf,
  describeShowDelay,
  extremesOf,
  goalHref,
  goalsPerQuarter,
  homeAwayOf,
  lacksResult,
  lateGoalsOf,
  leagueResultsOf,
  matchFlowOf,
  overviewOf,
  placePerRoundOf,
  programmeOf,
  recordsOf,
  resultsCardOrder,
  resultsOfSeason,
  resultsPerCompetition,
  scoreCountsOf,
  scorerLine,
  scorersByPlace,
  scorersCoverage,
  standingsAround,
  standingsLag,
  streaksOf,
  topFiveOf,
  topScorersOf,
  winStreaksOf,
} from './matches'

const match = (round: string, status: PublicMatch['status'], matchDate: string): PublicMatch => ({
  afterNinetyAgainst: null,
  afterNinetyFor: null,
  attendance: null,
  competition: 'Eredivisie',
  dataSource: 'wikipedia',
  dateText: null,
  extraTime: false,
  goals: [],
  goalsAgainst: status === 'played' ? 0 : null,
  goalsFor: status === 'played' ? 1 : null,
  home: true,
  kickoffAt: new Date(`${matchDate}T14:30:00Z`),
  matchDate,
  neutral: false,
  note: null,
  opponent: 'Testdorp FC',
  penaltiesAgainst: null,
  penaltiesFor: null,
  referee: null,
  refereeCountry: null,
  refereeFamilyName: null,
  refereeGivenName: null,
  round,
  stadium: null,
  status,
})

const season = [
  match('Speelronde 1', 'played', '2026-08-01'),
  match('Speelronde 2', 'played', '2026-08-08'),
  match('Speelronde 3', 'played', '2026-08-15'),
  match('Speelronde 4', 'played', '2026-08-22'),
  match('Speelronde 5', 'postponed', '2026-08-29'),
  match('Speelronde 6', 'scheduled', '2026-09-05'),
  match('Speelronde 7', 'scheduled', '2026-09-12'),
]

/** Between round 4 and the postponed round 5: the schedule has two matches still to come. */
const between = new Date('2026-08-25T12:00:00Z')

describe('describeShowDelay', () => {
  const now = new Date('2026-11-02T12:00:00Z')

  it('says five minutes for the current season, as long as its data is kept', () => {
    expect(describeShowDelay('2026/27', now)).toBe('binnen vijf minuten')
  })

  it('says an hour for a season that is over, as long as its data is kept', () => {
    expect(describeShowDelay('2025/26', now)).toBe('binnen een uur')
  })
})

describe('resultsOfSeason', () => {
  const newestFirst = overviewOf(season, between).results
  const rounds = (results: PublicMatch[]) => results.map((item) => item.round)

  it('keeps the newest result first in the current season', () => {
    expect(rounds(resultsOfSeason(newestFirst, '2026/27', between))).toEqual([
      'Speelronde 4',
      'Speelronde 3',
      'Speelronde 2',
      'Speelronde 1',
    ])
  })

  it('puts the first match of a season that is over first and the last one last', () => {
    expect(rounds(resultsOfSeason(newestFirst, '2025/26', between))).toEqual([
      'Speelronde 1',
      'Speelronde 2',
      'Speelronde 3',
      'Speelronde 4',
    ])
  })

  it('depends on the season and the moment of the visit, so the same results turn up in the other order later', () => {
    const nextSeason = new Date('2027-08-25T12:00:00Z')

    expect(rounds(resultsOfSeason(newestFirst, '2026/27', nextSeason))).toEqual(rounds(newestFirst).reverse())
  })

  it('leaves the list it is given alone', () => {
    resultsOfSeason(newestFirst, '2025/26', between)

    expect(rounds(newestFirst)).toEqual(['Speelronde 4', 'Speelronde 3', 'Speelronde 2', 'Speelronde 1'])
  })
})

describe('resultsPerCompetition', () => {
  const of = (competition: PublicMatch['competition'], round: string): PublicMatch => ({
    ...season[0]!,
    competition,
    round,
  })
  const mixed = [
    of('Play-offs Conference League', 'Halve finale'),
    of('KNVB Beker', 'Tweede ronde'),
    of('Eredivisie', 'Speelronde 1'),
    of('Eredivisie', 'Speelronde 2'),
    of('KNVB Beker', 'Derde ronde'),
  ]

  it('gives a list for each competition, the league first, then the cup, then the play-offs', () => {
    expect(resultsPerCompetition(mixed).map(({ competition }) => competition)).toEqual([
      'Eredivisie',
      'KNVB Beker',
      'Play-offs Conference League',
    ])
  })

  it('puts the Europa League after the play-offs', () => {
    expect(
      resultsPerCompetition([of('Europa League', 'Derde voorronde, wedstrijd 1/2'), ...mixed]).map(
        ({ competition }) => competition,
      ),
    ).toEqual(['Eredivisie', 'KNVB Beker', 'Play-offs Conference League', 'Europa League'])
  })

  it('lists the competitions of the old matches after the cup, with the Eerste divisie as the league', () => {
    const all = competitions.map((competition) => of(competition, 'Ronde'))

    expect(resultsPerCompetition(all).map(({ competition }) => competition)).toEqual([...resultsCardOrder])
    expect(
      resultsPerCompetition([
        of('UEFA Cup', 'Eerste ronde'),
        of('KNVB Beker', 'Derde ronde'),
        of('Eerste divisie', 'Wedstrijd 1'),
      ]).map(({ competition }) => competition),
    ).toEqual(['Eerste divisie', 'KNVB Beker', 'UEFA Cup'])
  })

  it('puts the nacompetitie after the Eerste divisie and the cup', () => {
    expect(
      resultsPerCompetition([
        of('Nacompetitie', 'Groep A, wedstrijd 1/4'),
        of('KNVB Beker', 'Finale'),
        of('Eerste divisie', 'Wedstrijd 1'),
      ]).map(({ competition }) => competition),
    ).toEqual(['Eerste divisie', 'KNVB Beker', 'Nacompetitie'])
  })

  it('has every competition exactly once in the order, so a new one can not be left out', () => {
    expect([...resultsCardOrder].sort()).toEqual([...competitions].sort())
  })

  it('keeps the order it was given inside each list', () => {
    expect(resultsPerCompetition(mixed).map(({ matches }) => matches.map((match) => match.round))).toEqual([
      ['Speelronde 1', 'Speelronde 2'],
      ['Tweede ronde', 'Derde ronde'],
      ['Halve finale'],
    ])
  })

  it('leaves out a competition without a result, and has nothing for no results', () => {
    expect(resultsPerCompetition([mixed[0]!]).map(({ competition }) => competition)).toEqual([
      'Play-offs Conference League',
    ])
    expect(resultsPerCompetition([])).toEqual([])
  })
})

describe('overviewOf', () => {
  it('puts the matches that have not begun in the programme, in the order they are given, a postponed one included', () => {
    expect(overviewOf(season, between).programme.map((item) => item.round)).toEqual([
      'Speelronde 5',
      'Speelronde 6',
      'Speelronde 7',
    ])
  })

  it('gives the results with the newest first', () => {
    expect(overviewOf(season, between).results.map((item) => item.round)).toEqual([
      'Speelronde 4',
      'Speelronde 3',
      'Speelronde 2',
      'Speelronde 1',
    ])
  })

  it('gives the newest match that has begun as the previous match for the homepage', () => {
    expect(overviewOf(season, between).previous?.round).toBe('Speelronde 4')
    expect(overviewOf([match('Speelronde 5', 'postponed', '2026-08-29')], between).previous).toBeUndefined()
  })

  it('takes the first match that has not begun as the next one, and not a postponed match', () => {
    expect(overviewOf(season, between).next?.round).toBe('Speelronde 6')
  })

  it('has no next match when only a postponed one is left, and nothing at all for no matches', () => {
    expect(overviewOf([match('Speelronde 5', 'postponed', '2026-08-29')], between).next).toBeUndefined()
    expect(overviewOf([], between)).toEqual({ next: undefined, previous: undefined, programme: [], results: [] })
  })

  describe('with a cancelled match', () => {
    // Round 5 will not be played: it stays in the results, and is never the previous match.
    const withCancelled = season.map((item) =>
      item.round === 'Speelronde 5' ? match('Speelronde 5', 'cancelled', '2026-08-29') : item,
    )
    const afterwards = new Date('2026-09-20T12:00:00Z')

    it('leaves it out of the programme, whatever the date', () => {
      expect(overviewOf(withCancelled, between).programme.map((item) => item.round)).toEqual([
        'Speelronde 6',
        'Speelronde 7',
      ])
      expect(programmeOf(withCancelled, afterwards)).toEqual([])
    })

    it('puts it in the results of its season, in its place', () => {
      expect(overviewOf(withCancelled, afterwards).results.map((item) => item.round)).toEqual([
        'Speelronde 7',
        'Speelronde 6',
        'Speelronde 5',
        'Speelronde 4',
        'Speelronde 3',
        'Speelronde 2',
        'Speelronde 1',
      ])
      expect(overviewOf(withCancelled, between).results.map((item) => item.round)).toContain('Speelronde 5')
    })

    it('is never the previous or the next match', () => {
      const early = new Date('2026-08-24T12:00:00Z')
      const overview = overviewOf(withCancelled, new Date('2026-09-01T12:00:00Z'))

      expect(overview.previous?.round).toBe('Speelronde 4')
      expect(overview.next?.round).toBe('Speelronde 6')
      expect(overviewOf([match('Speelronde 5', 'cancelled', '2026-08-29')], afterwards).previous).toBeUndefined()
      expect(overviewOf(withCancelled, early).next?.round).toBe('Speelronde 6')
    })
  })

  describe('with a match without a result', () => {
    // Round 5 was played, but nobody knows the result: it is in the results, with its day.
    const withUnknown = season.map((item) =>
      item.round === 'Speelronde 5' ? match('Speelronde 5', 'result_unknown', '2026-08-29') : item,
    )
    const afterwards = new Date('2026-09-20T12:00:00Z')

    it('has begun whatever the clock says, so it is in the results and never in the programme', () => {
      expect(overviewOf(withUnknown, between).programme.map((item) => item.round)).toEqual([
        'Speelronde 6',
        'Speelronde 7',
      ])
      expect(overviewOf(withUnknown, afterwards).results.map((item) => item.round)).toContain('Speelronde 5')
    })

    it('is never the previous match, which needs a result to show', () => {
      expect(overviewOf(withUnknown, new Date('2026-09-01T12:00:00Z')).previous?.round).toBe('Speelronde 4')
    })

    it('does not say that the result is still to come', () => {
      expect(lacksResult(match('Speelronde 5', 'result_unknown', '2026-08-29'), afterwards)).toBe(false)
    })

    it('does not count in the numbers of the season', () => {
      const unknown = match('Speelronde 5', 'result_unknown', '2026-08-29')

      expect(scoreCountsOf([...season, unknown])).toEqual(scoreCountsOf(season))
      expect(leagueResultsOf([...season, unknown])).toEqual(leagueResultsOf(season))
    })
  })

  it('does not change the list it is given', () => {
    const copy = [...season]

    overviewOf(season, between)

    expect(season).toEqual(copy)
  })

  it('has no previous match before the first kick-off of the season, and the whole season is the programme', () => {
    const coming = season.map((item) => ({ ...item, status: 'scheduled' as const }))
    const overview = overviewOf(coming, new Date('2026-07-01T12:00:00Z'))

    expect(overview.previous).toBeUndefined()
    expect(overview.results).toEqual([])
    expect(overview.next?.round).toBe('Speelronde 1')
  })

  it('has no next match after the last one has begun, and the previous match is the last of the season', () => {
    const finished = season.filter((item) => item.status !== 'postponed')
    const overview = overviewOf(finished, new Date('2026-10-01T12:00:00Z'))

    expect(overview.next).toBeUndefined()
    expect(overview.programme).toEqual([])
    expect(overview.previous?.round).toBe('Speelronde 7')
  })

  it('shows the same next match on the homepage as the first match with a date in the programme', () => {
    for (const now of [
      '2026-08-10T12:00:00Z',
      '2026-08-25T12:00:00Z',
      '2026-09-05T15:00:00Z',
      '2026-09-20T12:00:00Z',
    ]) {
      const overview = overviewOf(season, new Date(now))

      expect(overview.next).toBe(overview.programme.find((item) => item.status !== 'postponed'))
    }
  })

  describe('a match is split by its kick-off and not by its status', () => {
    const cup = (extra: Partial<PublicMatch> = {}): PublicMatch => ({
      ...match('Tweede ronde', 'scheduled', '2026-10-28'),
      competition: 'KNVB Beker',
      kickoffAt: new Date('2026-10-28T19:00:00Z'),
      ...extra,
    })
    const before = match('Speelronde 11', 'played', '2026-10-25')
    const after = match('Speelronde 12', 'scheduled', '2026-11-01')
    const overviewAt = (now: string, ...matches: PublicMatch[]) => overviewOf(matches, new Date(now))

    it('makes a cup match that has begun and has no result the previous match, never the next one', () => {
      const overview = overviewAt('2026-10-29T10:00:00Z', before, cup(), after)

      expect(overview.previous?.round).toBe('Tweede ronde')
      expect(overview.next?.round).toBe('Speelronde 12')
      expect(overview.results.map((item) => item.round)).toEqual(['Tweede ronde', 'Speelronde 11'])
      expect(overview.programme.map((item) => item.round)).toEqual(['Speelronde 12'])
    })

    it('counts a match in progress as begun: it is the previous match, with no result', () => {
      const overview = overviewAt('2026-10-28T19:30:00Z', before, cup(), after)

      expect(overview.previous?.round).toBe('Tweede ronde')
      expect(overview.next?.round).toBe('Speelronde 12')
    })

    it('counts a match as begun at the moment of the kick-off and not a moment before', () => {
      expect(overviewAt('2026-10-28T18:59:59.999Z', cup()).next?.round).toBe('Tweede ronde')
      expect(overviewAt('2026-10-28T19:00:00Z', cup()).previous?.round).toBe('Tweede ronde')
    })

    it('keeps a match without a kick-off in the programme until its day is over in Dutch time', () => {
      const day = cup({ kickoffAt: null, matchDate: '2026-10-28' })

      // The clocks went back on 25 October 2026, so Dutch time is an hour ahead of UTC.
      expect(overviewAt('2026-10-28T22:59:59Z', day).next?.round).toBe('Tweede ronde')
      expect(overviewAt('2026-10-28T23:00:00Z', day).previous?.round).toBe('Tweede ronde')
    })

    it('keeps a weekend without a kick-off in the programme until the end of its last day', () => {
      const weekend = cup({ dateText: '24-26 oktober 2026', kickoffAt: null, matchDate: '2026-10-24' })

      expect(overviewAt('2026-10-25T12:00:00Z', weekend).next?.round).toBe('Tweede ronde')
      expect(overviewAt('2026-10-26T22:59:59Z', weekend).next?.round).toBe('Tweede ronde')
      expect(overviewAt('2026-10-26T23:00:00Z', weekend).previous?.round).toBe('Tweede ronde')
    })

    it('finds the end of the day in summer time too, two hours ahead of UTC', () => {
      const day = cup({ kickoffAt: null, matchDate: '2026-08-28' })

      expect(overviewAt('2026-08-28T21:59:59Z', day).next?.round).toBe('Tweede ronde')
      expect(overviewAt('2026-08-28T22:00:00Z', day).previous?.round).toBe('Tweede ronde')
    })

    it('finds the end of a day that is 25 and one that is 23 hours long, where the clocks change', () => {
      const autumn = cup({ kickoffAt: null, matchDate: '2026-10-25' })
      const spring = cup({ kickoffAt: null, matchDate: '2027-03-28' })

      expect(overviewAt('2026-10-25T22:59:59Z', autumn).next).toBeDefined()
      expect(overviewAt('2026-10-25T23:00:00Z', autumn).previous).toBeDefined()
      expect(overviewAt('2027-03-28T21:59:59Z', spring).next).toBeDefined()
      expect(overviewAt('2027-03-28T22:00:00Z', spring).previous).toBeDefined()
    })

    it('keeps the kick-off as it is across the change of the clocks', () => {
      const late = cup({ kickoffAt: new Date('2026-10-25T00:30:00Z'), matchDate: '2026-10-25' })

      expect(overviewAt('2026-10-25T00:29:59Z', late).next).toBeDefined()
      expect(overviewAt('2026-10-25T00:30:00Z', late).previous).toBeDefined()
    })

    it('never makes a postponed match without a new date the previous or the next match, however long ago its day was', () => {
      const postponed = cup({ status: 'postponed' })
      const overview = overviewAt('2026-11-10T12:00:00Z', before, postponed)

      expect(overview.previous?.round).toBe('Speelronde 11')
      expect(overview.next).toBeUndefined()
      expect(overview.programme).toEqual([postponed])
    })

    it('treats a postponed match with a new date as a scheduled one', () => {
      const moved = cup({ kickoffAt: new Date('2026-11-18T19:00:00Z'), matchDate: '2026-11-18' })

      expect(overviewAt('2026-11-10T12:00:00Z', before, moved).next?.round).toBe('Tweede ronde')
      expect(overviewAt('2026-11-18T19:00:00Z', before, moved).previous?.round).toBe('Tweede ronde')
    })

    it('keeps a match that is played in the results, also if the clock says it has not begun', () => {
      const played = match('Speelronde 12', 'played', '2026-11-01')

      expect(overviewAt('2026-10-01T12:00:00Z', played).previous).toBe(played)
    })
  })
})

describe('standingsLag', () => {
  const played = match('Speelronde 7', 'played', '2026-10-04')
  const unplayed = (extra: Partial<PublicMatch> = {}): PublicMatch => ({
    ...match('Tweede ronde', 'scheduled', '2026-10-28'),
    kickoffAt: new Date('2026-10-28T19:00:00Z'),
    ...extra,
  })

  it('is false without a match that lacks a result, also when there are no matches', () => {
    const now = new Date('2026-11-05T12:00:00Z')

    expect(standingsLag([], now)).toBe(false)
    expect(standingsLag([played], now)).toBe(false)
  })

  it('is false for a match within the two hours of its kick-off, and true from the two hours on', () => {
    expect(standingsLag([played, unplayed()], new Date('2026-10-28T20:59:59.999Z'))).toBe(false)
    expect(standingsLag([played, unplayed()], new Date('2026-10-28T21:00:00Z'))).toBe(true)
  })

  it('is false for a postponed match and for a match still to come', () => {
    const now = new Date('2026-10-28T21:00:00Z')

    expect(standingsLag([played, unplayed({ status: 'postponed' })], now)).toBe(false)
    expect(
      standingsLag([played, unplayed({ kickoffAt: new Date('2026-12-01T19:00:00Z'), matchDate: '2026-12-01' })], now),
    ).toBe(false)
  })

  it('is false for a match without a kick-off on its day, and true from the day after in Dutch time', () => {
    const day = unplayed({ kickoffAt: null })

    expect(standingsLag([day], new Date('2026-10-28T22:59:59Z'))).toBe(false)
    expect(standingsLag([day], new Date('2026-10-28T23:00:00Z'))).toBe(true)
  })

  it('is true as soon as one match lacks a result, and false again when it has one', () => {
    const now = new Date('2026-11-05T12:00:00Z')

    expect(standingsLag([played, unplayed(), played], now)).toBe(true)
    expect(standingsLag([played, unplayed({ goalsAgainst: 1, goalsFor: 2, status: 'played' })], now)).toBe(false)
  })
})

describe('lacksResult', () => {
  const cup = (extra: Partial<PublicMatch> = {}): PublicMatch => ({
    ...match('Tweede ronde', 'scheduled', '2026-10-28'),
    kickoffAt: new Date('2026-10-28T19:00:00Z'),
    ...extra,
  })

  it('is false before the kick-off and for the first two hours of the match', () => {
    expect(lacksResult(cup(), new Date('2026-10-28T18:00:00Z'))).toBe(false)
    expect(lacksResult(cup(), new Date('2026-10-28T19:00:00Z'))).toBe(false)
    expect(lacksResult(cup(), new Date('2026-10-28T20:59:59.999Z'))).toBe(false)
  })

  it('is true exactly two hours after the kick-off, and after that', () => {
    expect(lacksResult(cup(), new Date('2026-10-28T21:00:00Z'))).toBe(true)
    expect(lacksResult(cup(), new Date('2026-11-05T12:00:00Z'))).toBe(true)
  })

  it('is false for a match with a result, so the sentence goes away when the result arrives', () => {
    const now = new Date('2026-10-29T10:00:00Z')
    const played = cup({ goalsAgainst: 1, goalsFor: 2, status: 'played' })

    expect(lacksResult(cup(), now)).toBe(true)
    expect(lacksResult(played, now)).toBe(false)
  })

  it('is true for a match that is played but has no score, since the result is not there', () => {
    const noScore = cup({ goalsAgainst: null, goalsFor: null, status: 'played' })

    expect(lacksResult(noScore, new Date('2026-10-29T10:00:00Z'))).toBe(true)
  })

  it('is false for a match without a kick-off on its day, and true from the day after in Dutch time', () => {
    const day = cup({ kickoffAt: null })

    expect(lacksResult(day, new Date('2026-10-28T12:00:00Z'))).toBe(false)
    expect(lacksResult(day, new Date('2026-10-28T22:59:59Z'))).toBe(false)
    expect(lacksResult(day, new Date('2026-10-28T23:00:00Z'))).toBe(true)
  })

  it('is false during a weekend without a kick-off, and true from the day after its last day', () => {
    const weekend = cup({ dateText: '24-26 oktober 2026', kickoffAt: null, matchDate: '2026-10-24' })

    expect(lacksResult(weekend, new Date('2026-10-25T12:00:00Z'))).toBe(false)
    expect(lacksResult(weekend, new Date('2026-10-27T12:00:00Z'))).toBe(true)
  })

  it('is false for a postponed match, a cancelled match, and for a match that is still to come', () => {
    expect(lacksResult(cup({ status: 'postponed' }), new Date('2026-11-05T12:00:00Z'))).toBe(false)
    expect(lacksResult(cup({ status: 'cancelled' }), new Date('2026-11-05T12:00:00Z'))).toBe(false)
    expect(lacksResult(cup(), new Date('2026-10-01T12:00:00Z'))).toBe(false)
  })
})

const row = (position: number, club: string): PublicStandingsRow => ({
  club,
  competition: 'Eredivisie',
  drawn: 0,
  goalDifference: 0,
  goalsAgainst: 0,
  goalsFor: 0,
  lost: 0,
  played: 0,
  points: 0,
  pointsDeducted: 0,
  position,
  validOn: '2026-10-18',
  won: 0,
})

const table = ['Een', 'Twee', 'Drie', 'sc Heerenveen', 'Vijf', 'Zes', 'Zeven'].map((club, index) =>
  row(index + 1, club),
)

describe('standingsAround', () => {
  it('gives three clubs with sc Heerenveen in the middle', () => {
    expect(standingsAround(table).map((item) => item.club)).toEqual(['Drie', 'sc Heerenveen', 'Vijf'])
  })

  it('keeps the real positions', () => {
    expect(standingsAround(table).map((item) => item.position)).toEqual([3, 4, 5])
  })

  it('gives the first three when sc Heerenveen is first or second, so it is the middle one only if possible', () => {
    const first = [row(1, 'sc Heerenveen'), ...table.slice(0, 3).map((item) => row(item.position + 1, item.club))]
    const second = [row(1, 'Een'), row(2, 'sc Heerenveen'), row(3, 'Drie'), row(4, 'Vier')]

    expect(standingsAround(first).map((item) => item.club)).toEqual(['sc Heerenveen', 'Een', 'Twee'])
    expect(standingsAround(second).map((item) => item.club)).toEqual(['Een', 'sc Heerenveen', 'Drie'])
  })

  it('gives the last three when sc Heerenveen is last', () => {
    const last = [row(1, 'Een'), row(2, 'Twee'), row(3, 'Drie'), row(4, 'Vier'), row(5, 'sc Heerenveen')]

    expect(standingsAround(last).map((item) => item.club)).toEqual(['Drie', 'Vier', 'sc Heerenveen'])
  })

  it('gives the first three when sc Heerenveen is not in the table, and all of a short table', () => {
    expect(standingsAround(table.filter((item) => item.club !== 'sc Heerenveen')).map((item) => item.club)).toEqual([
      'Een',
      'Twee',
      'Drie',
    ])
    expect(standingsAround(table.slice(0, 2))).toHaveLength(2)
    expect(standingsAround([])).toEqual([])
  })
})

type Goal = PublicMatch['goals'][number]

const goal = (player: string, options: Partial<Goal> = {}): Goal => ({
  minute: 10,
  ours: true,
  ownGoal: false,
  penalty: false,
  personFamilyName: null,
  personFamilyNamePrefix: null,
  personGivenName: null,
  personId: null,
  personSlug: null,
  player,
  playerId: null,
  playerPage: null,
  stoppageMinutes: null,
  ...options,
})

/** A played match of ours with these goals, and the result they add up to. */
const played = (goals: Goal[]): PublicMatch => ({
  ...match('Speelronde 1', 'played', '2026-08-01'),
  goals,
  goalsAgainst: goals.filter((item) => !item.ours).length,
  goalsFor: goals.filter((item) => item.ours).length,
})

describe('topScorersOf', () => {
  it('counts the goals per player over all the matches, the most first', () => {
    const matches = [played([goal('Proefman'), goal('Nepper')]), played([goal('Proefman')])]

    expect(topScorersOf(matches)).toEqual([
      { goals: 2, id: 'name:Proefman', player: 'Proefman', position: 1, surname: 'Proefman' },
      { goals: 1, id: 'name:Nepper', player: 'Nepper', position: 2, surname: 'Nepper' },
    ])
  })

  it('counts a penalty as a goal of the player', () => {
    expect(topScorersOf([played([goal('Proefman', { penalty: true }), goal('Proefman')])])).toEqual([
      { goals: 2, id: 'name:Proefman', player: 'Proefman', position: 1, surname: 'Proefman' },
    ])
  })

  it('does not count the own goal of an opponent for a player of ours, who has no goal from it', () => {
    expect(topScorersOf([played([goal('Teststraat', { ownGoal: true }), goal('Proefman')])])).toEqual([
      { goals: 1, id: 'name:Proefman', player: 'Proefman', position: 1, surname: 'Proefman' },
    ])
  })

  it('does not count an own goal of ours for anybody, or a goal of the opponent for a player with the same name', () => {
    const own = goal('Proefman', { minute: 20, ours: false, ownGoal: true })
    const against = goal('Proefman', { minute: 30, ours: false })

    expect(topScorersOf([played([own, against, goal('Nepper')])])).toEqual([
      { goals: 1, id: 'name:Nepper', player: 'Nepper', position: 1, surname: 'Nepper' },
    ])
  })

  it('puts level players on one place and in alphabetical order, and skips the places they take', () => {
    const matches = [
      played([goal('Zeta'), goal('Zeta'), goal('Beta'), goal('Beta'), goal('Alfa'), goal('Alfa'), goal('Gamma')]),
    ]

    expect(topScorersOf(matches).map((item) => [item.position, item.player, item.goals])).toEqual([
      [1, 'Alfa', 2],
      [1, 'Beta', 2],
      [1, 'Zeta', 2],
      [4, 'Gamma', 1],
    ])
  })

  it('lists everybody who scored, however many players that is and however few goals they have', () => {
    const names = Array.from({ length: 20 }, (_, index) => `Speler ${String(index + 1).padStart(2, '0')}`)
    const goals = [goal(names[0]!), goal(names[0]!), ...names.slice(1).map((name) => goal(name))]

    const scorers = topScorersOf([played(goals)])

    expect(scorers).toHaveLength(20)
    expect(scorers[0]).toEqual({
      givenName: 'Speler',
      goals: 2,
      id: 'name:Speler 01',
      player: 'Speler 01',
      position: 1,
      surname: '01',
    })
    expect(scorers.slice(1).every((item) => item.goals === 1 && item.position === 2)).toBe(true)
    expect(scorers.slice(1).map((item) => item.player)).toEqual(names.slice(1))
  })

  describe('with the persons the importer found', () => {
    /** A goal of a person: the name the importer kept, and the name of the match line. */
    const of = (id: number, given: null | string, family: null | string, shown: string, options: Partial<Goal> = {}) =>
      goal(shown, { personFamilyName: family, personGivenName: given, personId: id, ...options })

    it('counts per person and shows the name kept for him, with the person as the id', () => {
      const matches = [
        played([of(7, 'Luca', 'Oyen', 'Oyen'), of(8, 'Jacob', 'Trenskow', 'Trenskow')]),
        played([of(7, 'Luca', 'Oyen', 'L. Oyen')]),
      ]

      expect(topScorersOf(matches)).toEqual([
        { givenName: 'Luca', goals: 2, id: 'person:7', player: 'Luca Oyen', position: 1, surname: 'Oyen' },
        { givenName: 'Jacob', goals: 1, id: 'person:8', player: 'Jacob Trenskow', position: 2, surname: 'Trenskow' },
      ])
    })

    it('counts two titles of one person as one row, with the goals of both', () => {
      const matches = [
        played([
          of(1, 'Alfreð', 'Finnbogason', 'Finnbogason', { playerId: 5, playerPage: 'Alfreð Finnbogason' }),
          of(1, 'Alfreð', 'Finnbogason', 'Finnbogason', { playerPage: 'Alfred Finnbogason' }),
          of(1, 'Alfreð', 'Finnbogason', 'Finnbogason', { playerPage: 'Alfred Finnbogason' }),
        ]),
      ]

      expect(topScorersOf(matches)).toEqual([
        {
          givenName: 'Alfreð',
          goals: 3,
          id: 'person:1',
          player: 'Alfreð Finnbogason',
          position: 1,
          surname: 'Finnbogason',
        },
      ])
    })

    it('makes two rows of two people with the same surname', () => {
      const matches = [
        played([
          of(1, 'Bram', 'Jansen', 'Jansen'),
          of(2, 'Kees', 'Jansen', 'Jansen'),
          of(2, 'Kees', 'Jansen', 'Jansen'),
        ]),
      ]

      expect(topScorersOf(matches).map((item) => [item.position, item.player, item.id, item.goals])).toEqual([
        [1, 'Kees Jansen', 'person:2', 2],
        [2, 'Bram Jansen', 'person:1', 1],
      ])
    })

    it('shows the prefix and the family name together in the heavier weight', () => {
      expect(
        topScorersOf([
          played(
            [of(3, 'Mitchell', 'Bergen', 'Van Bergen')].map((item) => ({ ...item, personFamilyNamePrefix: 'van' })),
          ),
        ]),
      ).toEqual([
        {
          givenName: 'Mitchell',
          goals: 1,
          id: 'person:3',
          player: 'Mitchell van Bergen',
          position: 1,
          surname: 'van Bergen',
        },
      ])
    })

    it('puts people with the same goals from A to Z on the family name without the prefix', () => {
      const withPrefix = (id: number, given: string, prefix: string, family: string) =>
        of(id, given, family, family, { personFamilyNamePrefix: prefix })
      const matches = [
        played([
          of(1, 'Zoë', 'Zwart', 'Zwart'),
          withPrefix(2, 'Joost', 'van', 'Aken'),
          of(3, 'Cees', 'Boer', 'Boer'),
          withPrefix(4, 'Jan', 'de', 'Vries'),
        ]),
      ]

      expect(topScorersOf(matches).map((item) => item.player)).toEqual([
        'Joost van Aken',
        'Cees Boer',
        'Jan de Vries',
        'Zoë Zwart',
      ])
    })

    it('shows the whole name in the normal weight for a person without a family name', () => {
      expect(topScorersOf([played([of(4, 'Pelé', null, 'Pelé')])])).toEqual([
        { givenName: 'Pelé', goals: 1, id: 'person:4', player: 'Pelé', position: 1, surname: '' },
      ])
    })

    it('shows a person with one name as a surname', () => {
      expect(topScorersOf([played([of(5, null, 'Dinho', 'Dinho')])])).toEqual([
        { goals: 1, id: 'person:5', player: 'Dinho', position: 1, surname: 'Dinho' },
      ])
    })

    it('splits the name of the match page for a goal without a person, and guesses nothing else', () => {
      const matches = [
        played([
          goal('Ramon Zomer', { playerPage: 'Ramon Zomer' }),
          goal('Ramon Zomer', { playerPage: 'Ramon Zomer' }),
          goal('Onbekend'),
        ]),
      ]

      expect(topScorersOf(matches)).toEqual([
        { givenName: 'Ramon', goals: 2, id: 'page:Ramon Zomer', player: 'Ramon Zomer', position: 1, surname: 'Zomer' },
        { goals: 1, id: 'name:Onbekend', player: 'Onbekend', position: 2, surname: 'Onbekend' },
      ])
    })

    it('never shows the whole name of a scorer without a person as a surname', () => {
      const names = ['Ringo Meerveld', 'Jan Willem van Hanegem', 'Jon Dahl Tomasson']
      const rows = topScorersOf([played(names.map((name) => goal(name)))])

      expect(rows.map(({ givenName, surname }) => [givenName, surname])).toEqual([
        ['Jon', 'Dahl Tomasson'],
        ['Jan Willem', 'van Hanegem'],
        ['Ringo', 'Meerveld'],
      ])
      expect(rows.map((row) => row.player).toSorted()).toEqual(names.toSorted())
    })

    it('puts level scorers without a person in order on the surname, so Afonso Alves is under the A', () => {
      const rows = topScorersOf([played([goal('Lasse Nilsson'), goal('Afonso Alves'), goal('Joost van Aken')])])

      expect(rows.map((row) => row.player)).toEqual(['Joost van Aken', 'Afonso Alves', 'Lasse Nilsson'])
    })

    it('counts a goal without a person for its player, then its page, then its name, so no goal is lost', () => {
      const matches = [
        played([
          goal('Farji', { playerId: 9 }),
          goal('Farji', { playerId: 9, playerPage: 'Marko Farji' }),
          goal('Kemper', { playerPage: 'Boy Kemper' }),
          goal('Boy Kemper', { playerPage: 'Boy Kemper' }),
          goal('Kemper'),
        ]),
      ]

      expect(topScorersOf(matches).map((item) => [item.id, item.goals])).toEqual([
        ['id:9', 2],
        ['page:Boy Kemper', 2],
        ['name:Kemper', 1],
      ])
    })

    it('counts the goals of the opponent for nobody, also for a person who scored for us as well', () => {
      const matches = [played([of(7, 'Luca', 'Oyen', 'Oyen'), of(7, 'Luca', 'Oyen', 'Oyen', { ours: false })])]

      expect(topScorersOf(matches).map((item) => [item.player, item.goals])).toEqual([['Luca Oyen', 1]])
      expect(topScorersOf([played([of(7, 'Luca', 'Oyen', 'Oyen', { ours: false })])])).toEqual([])
    })

    it('does not count an own goal for a person', () => {
      const own = of(7, 'Luca', 'Oyen', 'Oyen', { ownGoal: true })
      const against = of(7, 'Luca', 'Oyen', 'Oyen', { ours: false, ownGoal: true })

      expect(topScorersOf([played([own, against])])).toEqual([])
    })
  })

  it('is empty without goals, for a match without scorers and for no matches', () => {
    expect(topScorersOf([])).toEqual([])
    expect(topScorersOf([played([])])).toEqual([])
    expect(topScorersOf([played([goal('Teststraat', { ours: false })])])).toEqual([])
  })
})

describe('scorersByPlace', () => {
  /** The places for players who scored the given number of goals each. */
  const places = (counts: Record<string, number>, short = false) => {
    const all = topScorersOf([
      played(Object.entries(counts).flatMap(([name, count]) => Array.from({ length: count }, () => goal(name)))),
    ])

    return scorersByPlace(short ? topFiveOf(all) : all).map((place) => [
      place.position,
      place.goals,
      place.players.map((player) => player.player),
    ])
  }

  it('has a place for each player when nobody has the same goals', () => {
    expect(places({ Alfa: 3, Beta: 2, Gamma: 1 })).toEqual([
      [1, 3, ['Alfa']],
      [2, 2, ['Beta']],
      [3, 1, ['Gamma']],
    ])
  })

  it('puts players with the same goals on one place before the last place, from A to Z on the surname', () => {
    expect(places({ Alfa: 4, Beta: 2, Delta: 2, Epsilon: 1, Gamma: 3 })).toEqual([
      [1, 4, ['Alfa']],
      [2, 3, ['Gamma']],
      [3, 2, ['Beta', 'Delta']],
      [5, 1, ['Epsilon']],
    ])
  })

  it('puts the players on the last place together, three or more of them too', () => {
    expect(places({ Alfa: 3, Beta: 1, Delta: 1, Epsilon: 1, Gamma: 1 })).toEqual([
      [1, 3, ['Alfa']],
      [2, 1, ['Beta', 'Delta', 'Epsilon', 'Gamma']],
    ])
  })

  it('has one place with one player for a single scorer, and none for nobody', () => {
    expect(places({ Alfa: 2 })).toEqual([[1, 2, ['Alfa']]])
    expect(scorersByPlace([])).toEqual([])
  })

  it('gives at most five places for the short list, however many players share the last one', () => {
    const counts = { Alfa: 5, Beta: 4, Delta: 2, Epsilon: 1, Eta: 1, Gamma: 3, Theta: 1, Zeta: 1 }

    expect(places(counts, true)).toEqual([
      [1, 5, ['Alfa']],
      [2, 4, ['Beta']],
      [3, 3, ['Gamma']],
      [4, 2, ['Delta']],
      [5, 1, ['Epsilon', 'Eta', 'Theta', 'Zeta']],
    ])
  })

  it('keeps the whole scorer in each place, with the id and the name parts', () => {
    const [place] = scorersByPlace(topScorersOf([played([goal('Alfa'), goal('Beta')])]))

    expect(place?.players.map((player) => player.id)).toEqual(['name:Alfa', 'name:Beta'])
    expect(place?.players.every((player) => player.goals === 1 && player.position === 1)).toBe(true)
  })
})

describe('topFiveOf', () => {
  /** Matches in which each player scored the given number of goals, in the order given. */
  const withGoals = (counts: Record<string, number>) => [
    played(Object.entries(counts).flatMap(([name, count]) => Array.from({ length: count }, () => goal(name)))),
  ]

  const top = (counts: Record<string, number>) =>
    topFiveOf(topScorersOf(withGoals(counts))).map((item) => [item.position, item.player, item.goals])

  it('is the first five of the list, in the same order and with the same figures', () => {
    const matches = withGoals({ Alfa: 7, Beta: 6, Delta: 4, Epsilon: 3, Eta: 1, Gamma: 5, Zeta: 2 })
    const all = topScorersOf(matches)

    expect(topFiveOf(all)).toEqual(all.slice(0, 5))
    expect(topFiveOf(all).map((item) => item.player)).toEqual(['Alfa', 'Beta', 'Gamma', 'Delta', 'Epsilon'])
  })

  it('has everybody when five players or fewer scored', () => {
    expect(top({ Alfa: 2, Beta: 1 })).toEqual([
      [1, 'Alfa', 2],
      [2, 'Beta', 1],
    ])
    expect(topFiveOf([])).toEqual([])
  })

  it('shows all the players who share fifth place, so it has more than five names', () => {
    expect(top({ Alfa: 5, Beta: 4, Delta: 2, Epsilon: 1, Eta: 1, Gamma: 3, Theta: 1, Zeta: 1 })).toEqual([
      [1, 'Alfa', 5],
      [2, 'Beta', 4],
      [3, 'Gamma', 3],
      [4, 'Delta', 2],
      [5, 'Epsilon', 1],
      [5, 'Eta', 1],
      [5, 'Theta', 1],
      [5, 'Zeta', 1],
    ])
  })

  it('keeps everybody in a place before the fifth, and leaves out those behind it', () => {
    // Three players share fourth place, so the next place is seventh: not in the top five.
    expect(top({ Alfa: 5, Beta: 4, Delta: 2, Epsilon: 2, Eta: 1, Gamma: 3, Zeta: 2 })).toEqual([
      [1, 'Alfa', 5],
      [2, 'Beta', 4],
      [3, 'Gamma', 3],
      [4, 'Delta', 2],
      [4, 'Epsilon', 2],
      [4, 'Zeta', 2],
    ])
  })

  it('does not take the sixth place into the top five when there is no tie for the fifth', () => {
    expect(top({ Alfa: 6, Beta: 5, Delta: 3, Epsilon: 2, Gamma: 4, Zeta: 1 }).map(([, player]) => player)).toEqual([
      'Alfa',
      'Beta',
      'Gamma',
      'Delta',
      'Epsilon',
    ])
  })
})

describe('scorersCoverage', () => {
  it('counts the played matches that have their scorers, or nothing of ours to name', () => {
    const noScorers = { ...played([]), goalsFor: 2 }
    const goalless = { ...played([]), goalsAgainst: 0, goalsFor: 0 }
    const lost = played([goal('Teststraat', { ours: false })])

    expect(scorersCoverage([played([goal('Proefman')]), noScorers, goalless, lost])).toEqual({ known: 3, played: 4 })
  })

  it('does not count matches that are not played yet', () => {
    expect(scorersCoverage([played([goal('Proefman')]), match('Speelronde 2', 'scheduled', '2026-08-08')])).toEqual({
      known: 1,
      played: 1,
    })
    expect(scorersCoverage([])).toEqual({ known: 0, played: 0 })
  })
})

describe('cleanSheetsOf', () => {
  const playedOn = (round: string, matchDate: string, goalsFor: number, goalsAgainst: number, home = true) => ({
    ...match(round, 'played', matchDate),
    goalsAgainst,
    goalsFor,
    home,
  })

  it('counts a 3–0 at home, a 1–0 away and a 0–0, and not a 0–1 away or a 2–1', () => {
    const matches = [
      playedOn('Speelronde 1', '2026-08-01', 3, 0),
      playedOn('Speelronde 2', '2026-08-08', 0, 1, false),
      playedOn('Speelronde 3', '2026-08-15', 1, 0, false),
      playedOn('Speelronde 4', '2026-08-22', 0, 0),
      playedOn('Speelronde 5', '2026-08-29', 2, 1),
    ]

    expect(cleanSheetsOf(matches).matches.map((item) => item.round)).toEqual([
      'Speelronde 4',
      'Speelronde 3',
      'Speelronde 1',
    ])
    expect(cleanSheetsOf(matches).played).toBe(5)
  })

  it('counts a match after extra time on its score, and a shoot-out not at all', () => {
    const afterExtraTime = { ...playedOn('Tweede ronde', '2026-09-23', 1, 0), extraTime: true }
    const shootOut = {
      ...playedOn('Derde ronde', '2026-10-28', 0, 0),
      extraTime: true,
      penaltiesAgainst: 5,
      penaltiesFor: 4,
    }

    expect(cleanSheetsOf([afterExtraTime, shootOut]).matches).toEqual([shootOut, afterExtraTime])
    expect(cleanSheetsOf([playedOn('Derde ronde', '2026-10-28', 1, 1)]).matches).toEqual([])
  })

  it('leaves out a match that is postponed or still to come, and a played match without a result', () => {
    const noResult = { ...match('Speelronde 9', 'played', '2026-10-01'), goalsAgainst: null, goalsFor: null }
    const matches = [
      playedOn('Speelronde 1', '2026-08-01', 1, 0),
      noResult,
      match('Speelronde 5', 'postponed', '2026-08-29'),
      match('Speelronde 6', 'scheduled', '2026-09-05'),
    ]

    expect(cleanSheetsOf(matches)).toEqual({ matches: [matches[0]], played: 1 })
  })

  it('gives nothing for a season without matches', () => {
    expect(cleanSheetsOf([])).toEqual({ matches: [], played: 0 })
  })
})

describe('leagueResultsOf', () => {
  const playedOn = (round: string, matchDate: string, goalsFor: number, goalsAgainst: number): PublicMatch => ({
    ...match(round, 'played', matchDate),
    goalsAgainst,
    goalsFor,
  })

  it('gives W for a win, G for a draw and V for a loss, on the score', () => {
    const matches = [
      playedOn('Speelronde 1', '2026-08-01', 3, 0),
      playedOn('Speelronde 2', '2026-08-08', 1, 1),
      playedOn('Speelronde 3', '2026-08-15', 0, 2),
      playedOn('Speelronde 4', '2026-08-22', 0, 0),
      playedOn('Speelronde 5', '2026-08-29', 2, 1),
    ]

    expect(leagueResultsOf(matches)).toEqual(['W', 'G', 'V', 'G', 'W'])
  })

  it('keeps the order the matches were played in, a postponed match where it was played', () => {
    // Round 3 was postponed and played after round 5, so it comes after it.
    const matches = [
      playedOn('Speelronde 1', '2026-08-01', 1, 0),
      playedOn('Speelronde 2', '2026-08-08', 0, 1),
      playedOn('Speelronde 4', '2026-08-22', 1, 1),
      playedOn('Speelronde 5', '2026-08-29', 2, 0),
      playedOn('Speelronde 3', '2026-09-02', 0, 3),
    ]

    expect(leagueResultsOf(matches)).toEqual(['W', 'V', 'G', 'W', 'V'])
  })

  it('leaves out a cup tie, a match without a score, and a match that is postponed or still to come', () => {
    const noScore: PublicMatch = {
      ...match('Speelronde 9', 'played', '2026-10-01'),
      goalsAgainst: null,
      goalsFor: null,
    }
    const cup: PublicMatch = { ...playedOn('Tweede ronde', '2026-09-23', 4, 0), competition: 'KNVB Beker' }
    const matches: PublicMatch[] = [
      playedOn('Speelronde 1', '2026-08-01', 1, 0),
      cup,
      noScore,
      match('Speelronde 5', 'postponed', '2026-08-29'),
      match('Speelronde 6', 'scheduled', '2026-09-05'),
    ]

    expect(leagueResultsOf(matches)).toEqual(['W'])
  })

  it('gives nothing for no matches or no league match, and does not change the list it is given', () => {
    const matches: PublicMatch[] = [{ ...playedOn('Tweede ronde', '2026-09-23', 1, 0), competition: 'KNVB Beker' }]
    const copy = [...matches]

    expect(leagueResultsOf([])).toEqual([])
    expect(leagueResultsOf(matches)).toEqual([])
    expect(matches).toEqual(copy)
  })
})

describe('scoreCountsOf', () => {
  const scoreOn = (matchDate: string, goalsFor: null | number, goalsAgainst: null | number): PublicMatch => ({
    ...match('Speelronde 1', 'played', matchDate),
    goalsAgainst,
    goalsFor,
  })
  const scores = (list: [number, number][]): PublicMatch[] =>
    list.map(([goalsFor, goalsAgainst], index) =>
      scoreOn(`2026-08-${String(index + 1).padStart(2, '0')}`, goalsFor, goalsAgainst),
    )
  const shown = (matches: PublicMatch[]) =>
    scoreCountsOf(matches).map(
      ({ count, goalsAgainst, goalsFor, outcome }) => `${goalsFor}-${goalsAgainst} ${count}x ${outcome}`,
    )

  it('counts every score and puts the best first: wins, then draws, then losses', () => {
    const matches = scores([
      [0, 1],
      [4, 0],
      [3, 0],
      [0, 1],
      [4, 1],
      [2, 2],
      [0, 1],
      [3, 0],
      [0, 0],
      [4, 0],
      [0, 1],
      [0, 1],
    ])

    expect(shown(matches)).toEqual([
      '4-0 2x win',
      '4-1 1x win',
      '3-0 2x win',
      '2-2 1x draw',
      '0-0 1x draw',
      '0-1 5x loss',
    ])
  })

  it('puts the score with the most goals first when the goal difference is the same', () => {
    expect(
      shown(
        scores([
          [3, 0],
          [4, 1],
          [5, 2],
          [1, 4],
          [0, 3],
          [2, 5],
        ]),
      ),
    ).toEqual(['5-2 1x win', '4-1 1x win', '3-0 1x win', '2-5 1x loss', '1-4 1x loss', '0-3 1x loss'])
  })

  it('puts a loss by one goal before a loss by three', () => {
    expect(
      shown(
        scores([
          [0, 3],
          [0, 1],
          [2, 3],
        ]),
      ),
    ).toEqual(['2-3 1x loss', '0-1 1x loss', '0-3 1x loss'])
  })

  it('puts the draws with the most goals first', () => {
    expect(
      shown(
        scores([
          [0, 0],
          [2, 2],
          [1, 1],
          [3, 3],
          [2, 2],
        ]),
      ),
    ).toEqual(['3-3 1x draw', '2-2 2x draw', '1-1 1x draw', '0-0 1x draw'])
  })

  it('counts a cup tie with the score after extra time, and its result from the shoot-out', () => {
    const shootOut = (penaltiesFor: number, penaltiesAgainst: number): PublicMatch => ({
      ...scoreOn('2026-09-23', 1, 1),
      competition: 'KNVB Beker',
      extraTime: true,
      penaltiesAgainst,
      penaltiesFor,
    })

    expect(shown([shootOut(5, 3), ...scores([[1, 0]])])).toEqual(['1-0 1x win', '1-1 1x win'])
    expect(shown([shootOut(3, 5), ...scores([[1, 0]])])).toEqual(['1-0 1x win', '1-1 1x loss'])
  })

  it('puts a level score won or lost on penalties among the wins or the losses, not among the draws', () => {
    const shootOut = (penaltiesFor: number, penaltiesAgainst: number): PublicMatch => ({
      ...scoreOn('2026-09-23', 1, 1),
      competition: 'KNVB Beker',
      extraTime: true,
      penaltiesAgainst,
      penaltiesFor,
    })
    // The draws come first in time, so only the outcome can put the others before them.
    const draws = scores([
      [2, 2],
      [0, 0],
    ])

    expect(shown([...draws, shootOut(5, 3), shootOut(3, 5)])).toEqual([
      '1-1 1x win',
      '2-2 1x draw',
      '0-0 1x draw',
      '1-1 1x loss',
    ])
  })

  it('keeps a level score that a shoot-out decided apart from a draw with the same score', () => {
    const shootOut: PublicMatch = {
      ...scoreOn('2026-09-23', 1, 1),
      competition: 'KNVB Beker',
      extraTime: true,
      penaltiesAgainst: 3,
      penaltiesFor: 5,
    }

    expect(shown([shootOut, ...scores([[1, 1]])])).toEqual(['1-1 1x win', '1-1 1x draw'])
  })

  it('leaves out a match without a score and a match that is not played', () => {
    const matches = [
      scoreOn('2026-08-01', 2, 0),
      scoreOn('2026-08-08', null, null),
      match('Speelronde 3', 'postponed', '2026-08-15'),
      match('Speelronde 4', 'scheduled', '2026-08-22'),
    ]

    expect(shown(matches)).toEqual(['2-0 1x win'])
  })

  it('gives one score for one match, nothing for no matches, and does not change the list', () => {
    const matches = scores([[2, 1]])
    const copy = [...matches]

    expect(shown(matches)).toEqual(['2-1 1x win'])
    expect(scoreCountsOf([])).toEqual([])
    expect(matches).toEqual(copy)
  })
})

describe('streaksOf', () => {
  // Round 1 to 8 as scores: the match in round n is played a week after the one before it.
  const scored = (scores: [number, number][]): PublicMatch[] =>
    scores.map(([goalsFor, goalsAgainst], index) => ({
      ...match(`Speelronde ${index + 1}`, 'played', `2026-08-${String(index * 7 + 1).padStart(2, '0')}`),
      goalsAgainst,
      goalsFor,
    }))
  const byLabel = (matches: PublicMatch[]) =>
    Object.fromEntries(streaksOf(matches).streaks.map(({ current, label, longest }) => [label, [current, longest]]))

  it('has the six streaks, in the order the card shows them', () => {
    expect(streaksOf(scored([[1, 0]])).streaks.map(({ label }) => label)).toEqual([
      'Ongeslagen',
      'Gewonnen',
      'Zonder winst',
      'Verloren',
      'Gescoord',
      'Zonder tegendoelpunt',
    ])
  })

  it('counts each streak apart, as it stands now and the longest', () => {
    // W G W W V G
    const matches = scored([
      [2, 0],
      [1, 1],
      [3, 1],
      [1, 0],
      [0, 2],
      [0, 0],
    ])

    expect(byLabel(matches)).toEqual({
      Gescoord: [0, 4],
      Gewonnen: [0, 2],
      Ongeslagen: [1, 4],
      Verloren: [0, 1],
      'Zonder tegendoelpunt': [1, 1],
      'Zonder winst': [2, 2],
    })
  })

  it('has a current streak of 0 when the latest match does not meet the condition, and counts a streak that runs', () => {
    const matches = scored([
      [0, 1],
      [0, 2],
      [2, 1],
      [1, 0],
      [3, 0],
    ])

    expect(byLabel(matches)).toMatchObject({
      Gescoord: [3, 3],
      Gewonnen: [3, 3],
      Ongeslagen: [3, 3],
      Verloren: [0, 2],
      'Zonder tegendoelpunt': [2, 2],
      'Zonder winst': [0, 2],
    })
  })

  it('finds the longest streak early in the season, when a shorter one runs now', () => {
    const matches = scored([
      [1, 0],
      [2, 0],
      [3, 0],
      [0, 1],
      [1, 0],
    ])

    expect(byLabel(matches)).toMatchObject({ Gewonnen: [1, 3] })
    expect(byLabel(matches)['Zonder tegendoelpunt']).toEqual([1, 3])
  })

  it('finds the longest streak late in the season, when the current one is 0', () => {
    const matches = scored([
      [0, 1],
      [1, 1],
      [1, 2],
      [0, 3],
      [0, 0],
      [0, 0],
      [1, 0],
      [2, 0],
      [0, 1],
    ])

    expect(byLabel(matches)).toMatchObject({ Ongeslagen: [0, 4], 'Zonder tegendoelpunt': [0, 4] })
  })

  it('counts a match whose scorers are not known, because the streaks come from the score', () => {
    const matches = scored([
      [1, 0],
      [2, 0],
    ])

    expect(matches.every((item) => item.goals.length === 0)).toBe(true)
    expect(byLabel(matches)).toMatchObject({ Gewonnen: [2, 2] })
  })

  it('gives the latest five matches, the oldest first, with their results', () => {
    const matches = scored([
      [0, 3],
      [1, 0],
      [1, 1],
      [0, 2],
      [2, 2],
      [4, 1],
      [0, 0],
    ])
    const { last } = streaksOf(matches)

    expect(last.map(({ match: item }) => item.round)).toEqual([
      'Speelronde 3',
      'Speelronde 4',
      'Speelronde 5',
      'Speelronde 6',
      'Speelronde 7',
    ])
    expect(last.map(({ result }) => result)).toEqual(['G', 'V', 'G', 'W', 'G'])
  })

  it('counts a cup tie that a shoot-out decided as a win or a loss in every streak', () => {
    const cup = (penaltiesFor: number, penaltiesAgainst: number): PublicMatch => ({
      ...match('Beker', 'played', '2026-08-01'),
      competition: 'KNVB Beker',
      extraTime: true,
      goalsAgainst: 1,
      goalsFor: 1,
      penaltiesAgainst,
      penaltiesFor,
    })
    const labels = (matches: PublicMatch[]) =>
      Object.fromEntries(streaksOf(matches, 'all').streaks.map(({ current, label }) => [label, current]))
    const won = streaksOf([cup(4, 3)], 'all')
    const lost = streaksOf([cup(3, 4)], 'all')

    expect(labels([cup(4, 3)])).toMatchObject({ Gewonnen: 1, Ongeslagen: 1, Verloren: 0, 'Zonder winst': 0 })
    expect(labels([cup(3, 4)])).toMatchObject({ Gewonnen: 0, Ongeslagen: 0, Verloren: 1, 'Zonder winst': 1 })
    expect(won.last.map(({ result }) => result)).toEqual(['W'])
    expect(lost.last.map(({ result }) => result)).toEqual(['V'])
  })

  it('leaves out a cup tie, a match without a score and a match that is not played', () => {
    const matches: PublicMatch[] = [
      ...scored([[1, 0]]),
      { ...match('Tweede ronde', 'played', '2026-08-10'), competition: 'KNVB Beker', goalsAgainst: 5, goalsFor: 0 },
      { ...match('Speelronde 3', 'played', '2026-08-15'), goalsAgainst: null, goalsFor: null },
      match('Speelronde 4', 'postponed', '2026-08-22'),
      match('Speelronde 5', 'scheduled', '2026-08-29'),
    ]
    const result = streaksOf(matches)

    expect(result.played).toBe(1)
    expect(result.last).toHaveLength(1)
    expect(byLabel(matches)).toMatchObject({ Verloren: [0, 0] })
    expect(byLabel(matches)).toMatchObject({ Gewonnen: [1, 1] })
  })

  it('puts a postponed match where it was played', () => {
    // Round 3 was postponed and played after round 5, so it is the latest match.
    const won = (round: string, matchDate: string): PublicMatch => ({
      ...match(round, 'played', matchDate),
      goalsAgainst: 0,
      goalsFor: 1,
    })
    const matches = [
      won('Speelronde 1', '2026-08-01'),
      won('Speelronde 2', '2026-08-08'),
      won('Speelronde 4', '2026-08-22'),
      won('Speelronde 5', '2026-08-29'),
      { ...match('Speelronde 3', 'played', '2026-09-05'), goalsAgainst: 2, goalsFor: 0 },
    ]

    expect(byLabel(matches)).toMatchObject({ Gewonnen: [0, 4] })
    expect(streaksOf(matches).last.at(-1)?.match.round).toBe('Speelronde 3')
  })

  it('works for one match', () => {
    const result = streaksOf(scored([[0, 1]]))

    expect(result.played).toBe(1)
    expect(result.last).toHaveLength(1)
    expect(
      Object.fromEntries(result.streaks.map(({ current, label, longest }) => [label, [current, longest]])),
    ).toEqual({
      Gescoord: [0, 0],
      Gewonnen: [0, 0],
      Ongeslagen: [0, 0],
      Verloren: [1, 1],
      'Zonder tegendoelpunt': [0, 0],
      'Zonder winst': [1, 1],
    })
  })

  it('gives all zero and no matches for no matches, and does not change the list it is given', () => {
    const matches = scored([[1, 0]])
    const copy = [...matches]

    expect(streaksOf([])).toEqual({
      last: [],
      played: 0,
      streaks: expect.arrayContaining([{ current: 0, label: 'Ongeslagen', longest: 0 }]),
    })
    expect(streaksOf([]).streaks.every(({ current, longest }) => current === 0 && longest === 0)).toBe(true)
    streaksOf(matches)
    expect(matches).toEqual(copy)
  })
})

describe('lateGoalsOf', () => {
  const minutes = (...list: [number, (null | number)?][]) =>
    played(list.map(([minute, stoppageMinutes = null]) => goal('Proefman', { minute, stoppageMinutes })))

  it('counts from minute 81: 80 is not late and 81 is', () => {
    expect(lateGoalsOf([minutes([80])]).late).toEqual({ conceded: 0, scored: 0 })
    expect(lateGoalsOf([minutes([81])]).late).toEqual({ conceded: 0, scored: 1 })
  })

  it('counts a goal in the stoppage time of the first half as stoppage time, and not as late', () => {
    expect(lateGoalsOf([minutes([45, 1])])).toEqual({
      late: { conceded: 0, scored: 0 },
      stoppage: { conceded: 0, scored: 1 },
    })
  })

  it('counts 90+3 as late and as stoppage time, both', () => {
    expect(lateGoalsOf([minutes([90, 3])])).toEqual({
      late: { conceded: 0, scored: 1 },
      stoppage: { conceded: 0, scored: 1 },
    })
  })

  it('counts a goal without added time for its minute alone, also at 90', () => {
    expect(lateGoalsOf([minutes([90])])).toEqual({
      late: { conceded: 0, scored: 1 },
      stoppage: { conceded: 0, scored: 0 },
    })
  })

  it('counts a goal in extra time as late, and one in the added time of extra time as stoppage time', () => {
    expect(lateGoalsOf([minutes([105], [120, 2])])).toEqual({
      late: { conceded: 0, scored: 2 },
      stoppage: { conceded: 0, scored: 1 },
    })
  })

  it('counts the goals of the opponent as against, and an own goal for the club that profits', () => {
    const matches = [
      played([
        goal('Teststraat', { minute: 85, ours: false }),
        goal('Proefman', { minute: 88, ours: false, ownGoal: true, stoppageMinutes: null }),
        goal('Teststraat', { minute: 90, ours: true, ownGoal: true, stoppageMinutes: 1 }),
      ]),
    ]

    expect(lateGoalsOf(matches)).toEqual({
      late: { conceded: 2, scored: 1 },
      stoppage: { conceded: 0, scored: 1 },
    })
  })

  it('leaves out a minute that can not be played (0)', () => {
    expect(lateGoalsOf([minutes([0, 2])])).toEqual({
      late: { conceded: 0, scored: 0 },
      stoppage: { conceded: 0, scored: 0 },
    })
  })

  it('counts the cup for all the matches and leaves it out for the league', () => {
    const cup = { ...minutes([85]), competition: 'KNVB Beker' as const }

    expect(lateGoalsOf([minutes([85]), cup], 'all').late.scored).toBe(2)
    expect(lateGoalsOf([minutes([85]), cup], 'league').late.scored).toBe(1)
  })

  it('counts the matches the card per quarter counts: known goals of a played match', () => {
    const scheduled = { ...minutes([85]), status: 'scheduled' as const }
    const noGoals = { ...match('Speelronde 2', 'played', '2026-08-08'), goalsAgainst: 1, goalsFor: 2 }

    expect(lateGoalsOf([scheduled, noGoals, minutes([85])]).late.scored).toBe(1)
  })

  it('says 0 and 0 without a match', () => {
    expect(lateGoalsOf([])).toEqual({ late: { conceded: 0, scored: 0 }, stoppage: { conceded: 0, scored: 0 } })
  })
})

describe('a goal without a minute', () => {
  const unknown = (...rest: Goal[]) => played([goal('Onbekend', { minute: null }), ...rest])

  it('keeps its whole match out of the quarters and the late goals', () => {
    const match = unknown(goal('Proefman', { minute: 85, stoppageMinutes: 1 }))

    expect(goalsPerQuarter([match])).toMatchObject({ known: 0, played: 1, scored: [0, 0, 0, 0, 0, 0] })
    expect(lateGoalsOf([match])).toEqual({ late: { conceded: 0, scored: 0 }, stoppage: { conceded: 0, scored: 0 } })
  })

  it('is no earliest or latest goal itself, but the other goals of its match are', () => {
    const extremes = extremesOf([unknown(goal('Proefman', { minute: 20 }))])

    expect(extremes.earliestGoal?.goal.player).toBe('Proefman')
    expect(extremes.latestGoal?.goal.player).toBe('Proefman')
  })

  it('leaves the match out of the flow, which reads the order of the goals, and does not break on it', () => {
    const flow = matchFlowOf([unknown(goal('Proefman', { minute: 20 })), played([goal('Proefman', { minute: 20 })])])

    expect(flow).toMatchObject({ known: 1, played: 2 })
    expect(flow.firstGoal.ours.matches).toBe(1)
  })
})

describe('goalsPerQuarter', () => {
  const minutes = (...list: number[]) => played(list.map((minute) => goal('Proefman', { minute })))

  it('puts minutes 1 to 15, 16 to 30, 31 to 45, 46 to 60, 61 to 75 and 76 to 90 in the six quarters', () => {
    const matches = [
      minutes(1, 15),
      minutes(16, 30),
      minutes(31, 45),
      minutes(46, 60),
      minutes(61, 75),
      minutes(76, 90),
    ]

    expect(goalsPerQuarter(matches).scored).toEqual([2, 2, 2, 2, 2, 2])
  })

  it('puts 15 in the first quarter and 16 in the second', () => {
    expect(goalsPerQuarter([minutes(15)]).scored).toEqual([1, 0, 0, 0, 0, 0])
    expect(goalsPerQuarter([minutes(16)]).scored).toEqual([0, 1, 0, 0, 0, 0])
  })

  it('counts a goal in stoppage time in the quarter before it: 45+1 in 31–45 and 90+3 in 76–90', () => {
    const matches = [
      played([
        goal('Proefman', { minute: 45, stoppageMinutes: 1 }),
        goal('Nepper', { minute: 90, stoppageMinutes: 3 }),
      ]),
    ]

    expect(goalsPerQuarter(matches).scored).toEqual([0, 0, 1, 0, 0, 1])
  })

  it('counts minute 45 and minute 46 in different quarters', () => {
    expect(goalsPerQuarter([minutes(45, 46)]).scored).toEqual([0, 0, 1, 1, 0, 0])
  })

  it('leaves out a goal in extra time, from minute 91', () => {
    const matches = [minutes(90, 91, 105, 120)]

    expect(goalsPerQuarter(matches).scored).toEqual([0, 0, 0, 0, 0, 1])
  })

  it('leaves out a goal in stoppage time of extra time', () => {
    const matches = [played([goal('Proefman', { minute: 120, stoppageMinutes: 2 })])]

    expect(goalsPerQuarter(matches)).toMatchObject({ known: 1, scored: [0, 0, 0, 0, 0, 0] })
  })

  it('counts a match as known only when it has the minute of every goal', () => {
    const partly = played([goal('Onbekend', { minute: null }), goal('Proefman', { minute: 20 })])

    expect(goalsPerQuarter([partly, minutes(10)])).toMatchObject({ known: 1, played: 2, scored: [1, 0, 0, 0, 0, 0] })
  })

  it('leaves out a match with a goal in minute 0, which no match has', () => {
    expect(goalsPerQuarter([minutes(0, 20)])).toMatchObject({ known: 0, scored: [0, 0, 0, 0, 0, 0] })
  })

  it('counts the goals of the opponents as goals against', () => {
    const matches = [played([goal('Proefman', { minute: 10 }), goal('Teststraat', { minute: 80, ours: false })])]

    expect(goalsPerQuarter(matches)).toMatchObject({ conceded: [0, 0, 0, 0, 0, 1], scored: [1, 0, 0, 0, 0, 0] })
  })

  it('counts an own goal for the club that profits: ours is a goal for us, not ours is a goal against', () => {
    const matches = [
      played([
        goal('Teststraat', { minute: 20, ours: true, ownGoal: true }),
        goal('Proefman', { minute: 50, ours: false, ownGoal: true }),
      ]),
    ]

    expect(goalsPerQuarter(matches)).toMatchObject({ conceded: [0, 0, 0, 1, 0, 0], scored: [0, 1, 0, 0, 0, 0] })
  })

  it('counts the matches in the league and the cup alike', () => {
    const cup = { ...minutes(10), competition: 'KNVB Beker' as const }

    expect(goalsPerQuarter([minutes(10), cup]).scored).toEqual([2, 0, 0, 0, 0, 0])
  })

  it('counts a goalless draw as a match whose goals are known, without a goal', () => {
    const draw = { ...match('Speelronde 2', 'played', '2026-08-08'), goalsAgainst: 0, goalsFor: 0 }

    expect(goalsPerQuarter([draw, minutes(10)])).toEqual({
      conceded: [0, 0, 0, 0, 0, 0],
      extraTime: false,
      known: 2,
      played: 2,
      scored: [1, 0, 0, 0, 0, 0],
    })
  })

  it('leaves out a match with a score and no goals, because the page named none or they did not fit', () => {
    const noGoals = { ...match('Speelronde 2', 'played', '2026-08-08'), goalsAgainst: 1, goalsFor: 2 }

    expect(goalsPerQuarter([noGoals, minutes(10)])).toMatchObject({ known: 1, played: 2 })
  })

  it('leaves out a played match without a score, and a match that is not played, even with goals', () => {
    const noScore = { ...minutes(10), goalsAgainst: null, goalsFor: null }
    const scheduled = { ...minutes(10), status: 'scheduled' as const }

    expect(goalsPerQuarter([noScore, scheduled, minutes(70)])).toEqual({
      conceded: [0, 0, 0, 0, 0, 0],
      extraTime: false,
      known: 1,
      played: 2,
      scored: [0, 0, 0, 0, 1, 0],
    })
  })

  it('says a match in the count went to extra time, and leaves out its goals after minute 90', () => {
    const tie = { ...minutes(10, 100), competition: 'KNVB Beker' as const, extraTime: true }

    expect(goalsPerQuarter([minutes(20), tie])).toMatchObject({ extraTime: true, scored: [1, 1, 0, 0, 0, 0] })
  })

  it('says no extra time when no match in the count had it', () => {
    expect(goalsPerQuarter([minutes(10), minutes(20)]).extraTime).toBe(false)
  })

  it('does not say extra time for a match that is not in the count, such as one without goals or not played', () => {
    const noGoals = {
      ...match('Speelronde 2', 'played', '2026-08-08'),
      competition: 'KNVB Beker' as const,
      extraTime: true,
      goalsAgainst: 1,
      goalsFor: 2,
    }
    const scheduled = { ...minutes(10), extraTime: true, status: 'scheduled' as const }

    expect(goalsPerQuarter([minutes(10), noGoals, scheduled]).extraTime).toBe(false)
  })

  it('gives zeroes and no matches for a season without matches', () => {
    expect(goalsPerQuarter([])).toEqual({
      conceded: [0, 0, 0, 0, 0, 0],
      extraTime: false,
      known: 0,
      played: 0,
      scored: [0, 0, 0, 0, 0, 0],
    })
  })

  it('does not change the list it is given', () => {
    const matches = [minutes(10, 50)]
    const copy = structuredClone(matches)

    goalsPerQuarter(matches)

    expect(matches).toEqual(copy)
  })
})

describe('matchFlowOf', () => {
  const ours = (minute: number, stoppageMinutes: null | number = null) =>
    goal('Proefman', { minute, ours: true, stoppageMinutes })
  const theirs = (minute: number, stoppageMinutes: null | number = null) =>
    goal('Teststraat', { minute, ours: false, stoppageMinutes })
  const row = (matches: number, won: number, drawn: number, lost: number, points: number) => ({
    drawn,
    lost,
    matches,
    points,
    won,
  })
  const none = row(0, 0, 0, 0, 0)

  it('puts a match in "we score first" when our goal comes first, with its result and points', () => {
    const flow = matchFlowOf([played([ours(10), theirs(30), ours(60)]), played([ours(10), theirs(30), theirs(60)])])

    expect(flow.firstGoal).toEqual({ opponent: none, ours: row(2, 1, 0, 1, 3) })
  })

  it('counts two points for a win in both tables when the season gave two', () => {
    const matches = [played([ours(10), theirs(30), ours(60)]), played([ours(10), theirs(30), theirs(60)])]
    const flow = matchFlowOf(matches, 2)

    expect(flow.firstGoal.ours).toEqual(row(2, 1, 0, 1, 2))
    expect(flow.atHalfTime.level.points).toBe(2)
  })

  it('puts a match in "the opponent scores first" when their goal comes first', () => {
    const flow = matchFlowOf([played([theirs(10), ours(30), ours(60)]), played([theirs(20), ours(30)])])

    expect(flow.firstGoal).toEqual({ opponent: row(2, 1, 1, 0, 4), ours: none })
  })

  it('leaves a goalless draw out of the first goal, and counts it at half-time as level', () => {
    const draw = { ...played([]), goalsAgainst: 0, goalsFor: 0 }
    const flow = matchFlowOf([draw])

    expect(flow).toMatchObject({ known: 1, played: 1, unknownFirstGoal: 0 })
    expect(flow.firstGoal).toEqual({ opponent: none, ours: none })
    expect(flow.atHalfTime).toEqual({ ahead: none, behind: none, level: row(1, 0, 1, 0, 1) })
  })

  it('puts the goals in the order of the clock and not in the order of the data', () => {
    // The page lists the goals of the home club before those of the away club.
    const flow = matchFlowOf([played([ours(70), theirs(5)])])

    expect(flow.firstGoal.opponent.matches).toBe(1)
    expect(flow.firstGoal.ours.matches).toBe(0)
  })

  it('does not know the first goal when both clubs score in the first minute with a goal', () => {
    const flow = matchFlowOf([played([ours(12), theirs(12), ours(80)])])

    expect(flow).toMatchObject({ known: 1, unknownFirstGoal: 1 })
    expect(flow.firstGoal).toEqual({ opponent: none, ours: none })
    expect(flow.atHalfTime.level.matches).toBe(1)
  })

  it('knows the first goal when it is two goals of one club in the same minute', () => {
    const flow = matchFlowOf([played([ours(12), ours(12), theirs(50)])])

    expect(flow.unknownFirstGoal).toBe(0)
    expect(flow.firstGoal.ours.matches).toBe(1)
  })

  it('knows the first goal when the same minute only comes after it', () => {
    const flow = matchFlowOf([played([theirs(5), ours(40), theirs(40)])])

    expect(flow.unknownFirstGoal).toBe(0)
    expect(flow.firstGoal.opponent.matches).toBe(1)
  })

  it('puts 45 before 45+1 and 45+1 before 45+2, so they have an order', () => {
    const flow = matchFlowOf([played([ours(45, 1), theirs(45), ours(45, 2)])])

    expect(flow.unknownFirstGoal).toBe(0)
    expect(flow.firstGoal.opponent.matches).toBe(1)
  })

  it('does not know the first goal when both clubs score in the same stoppage minute', () => {
    expect(matchFlowOf([played([ours(45, 2), theirs(45, 2)])]).unknownFirstGoal).toBe(1)
  })

  it('counts a goal in minute 45 and in the stoppage time of the first half for half-time', () => {
    const flow = matchFlowOf([played([ours(45)]), played([ours(45, 3)]), played([theirs(45, 1), ours(80)])])

    expect(flow.atHalfTime).toEqual({ ahead: row(2, 2, 0, 0, 6), behind: row(1, 0, 1, 0, 1), level: none })
  })

  it('does not count a goal from minute 46 for half-time', () => {
    const flow = matchFlowOf([played([theirs(46)]), played([ours(46), ours(60)])])

    expect(flow.atHalfTime).toEqual({ ahead: none, behind: none, level: row(2, 1, 0, 1, 3) })
  })

  it('splits half-time into ahead, level and behind with the result of each', () => {
    const flow = matchFlowOf([
      played([ours(10), theirs(70)]),
      played([ours(10), theirs(20), ours(80)]),
      played([theirs(10), ours(20), theirs(80)]),
      played([theirs(10), theirs(40), ours(60)]),
    ])

    expect(flow.atHalfTime).toEqual({
      ahead: row(1, 0, 1, 0, 1),
      behind: row(1, 0, 0, 1, 0),
      level: row(2, 1, 0, 1, 3),
    })
  })

  it('counts an own goal for the club that profits', () => {
    const own = goal('Teststraat', { minute: 10, ours: true, ownGoal: true })
    const flow = matchFlowOf([played([own, theirs(50)])])

    expect(flow.firstGoal.ours).toEqual(row(1, 0, 1, 0, 1))
  })

  it('counts a win after trailing, also when the club led later', () => {
    const flow = matchFlowOf([played([theirs(10), ours(30), ours(60)]), played([ours(10), theirs(20), ours(60)])])

    expect(flow).toMatchObject({ notWonAfterLead: 0, wonAfterTrailing: 1 })
  })

  it('counts a draw or a loss after a lead as not won after leading, and a win after a lead not', () => {
    const flow = matchFlowOf([
      played([ours(10), theirs(50)]),
      played([ours(10), theirs(50), theirs(80)]),
      played([ours(10), theirs(50), ours(80)]),
      played([theirs(10), theirs(20)]),
    ])

    expect(flow).toMatchObject({ notWonAfterLead: 2, wonAfterTrailing: 0 })
  })

  it('counts a win on penalties after trailing, and a loss on penalties after leading', () => {
    const shootOut = (goals: Goal[], penaltiesFor: number, penaltiesAgainst: number) => ({
      ...played(goals),
      penaltiesAgainst,
      penaltiesFor,
    })

    expect(matchFlowOf([shootOut([theirs(10), ours(50)], 4, 3)])).toMatchObject({
      notWonAfterLead: 0,
      wonAfterTrailing: 1,
    })
    expect(matchFlowOf([shootOut([ours(10), theirs(50)], 3, 4)])).toMatchObject({
      notWonAfterLead: 1,
      wonAfterTrailing: 0,
    })
  })

  it('counts a draw after trailing as neither', () => {
    expect(matchFlowOf([played([theirs(10), ours(50)])])).toMatchObject({ notWonAfterLead: 0, wonAfterTrailing: 0 })
  })

  it('leaves a lead out when it depends on the order within a minute', () => {
    // 1-0 or 0-1 after minute 20, then level: a lead or a trail only if the order were known.
    const flow = matchFlowOf([played([ours(20), theirs(20)]), played([theirs(20), ours(20), ours(70)])])

    expect(flow).toMatchObject({ notWonAfterLead: 0, wonAfterTrailing: 0 })
  })

  it('counts a lead that every order within a minute has, such as two goals against one', () => {
    const flow = matchFlowOf([played([ours(20), ours(20), theirs(20), theirs(60)])])

    expect(flow.notWonAfterLead).toBe(1)
  })

  it('leaves out a match without known goals, and a match that is not played', () => {
    const noGoals = { ...match('Speelronde 2', 'played', '2026-08-08'), goalsAgainst: 1, goalsFor: 2 }
    const scheduled = { ...played([ours(10)]), status: 'scheduled' as const }
    const flow = matchFlowOf([noGoals, scheduled, played([ours(10)])])

    expect(flow).toMatchObject({ known: 1, played: 2 })
    expect(flow.firstGoal.ours.matches).toBe(1)
  })

  it('leaves out a played match without a score', () => {
    const noScore = { ...played([ours(10)]), goalsAgainst: null, goalsFor: null }

    expect(matchFlowOf([noScore])).toMatchObject({ known: 0 })
  })

  it('leaves out a cup match, in the count and in the matches played', () => {
    const cup = { ...played([ours(10)]), competition: 'KNVB Beker' as const }

    expect(matchFlowOf([cup, played([ours(10)])])).toMatchObject({ known: 1, played: 1 })
  })

  it('gives zeroes for a season without matches', () => {
    expect(matchFlowOf([])).toEqual({
      atHalfTime: { ahead: none, behind: none, level: none },
      firstGoal: { opponent: none, ours: none },
      known: 0,
      notWonAfterLead: 0,
      played: 0,
      unknownFirstGoal: 0,
      wonAfterTrailing: 0,
    })
  })

  it('does not change the list it is given', () => {
    const matches = [played([ours(70), theirs(5)])]
    const copy = structuredClone(matches)

    matchFlowOf(matches)

    expect(matches).toEqual(copy)
  })
})

describe('extremesOf', () => {
  /** A played match with this score, and these goals if it has any. */
  const scored = (round: string, goalsFor: number, goalsAgainst: number, goals: Goal[] = []): PublicMatch => ({
    ...match(round, 'played', `2026-08-${String(Number(round.replace(/\D/g, '')) + 8).padStart(2, '0')}`),
    goals,
    goalsAgainst,
    goalsFor,
  })
  const rounds = (...list: (PublicMatch | undefined)[]) => list.map((item) => item?.round)

  it('picks the biggest win, the biggest loss and the match with the most goals from the score', () => {
    const matches = [
      scored('Speelronde 1', 3, 0),
      scored('Speelronde 2', 0, 2),
      scored('Speelronde 3', 1, 5),
      scored('Speelronde 4', 2, 1),
    ]
    const extremes = extremesOf(matches)

    expect(extremes.biggestWin?.round).toBe('Speelronde 1')
    expect(extremes.biggestLoss?.round).toBe('Speelronde 3')
    expect(extremes.mostGoals?.round).toBe('Speelronde 3')
    expect(extremes.played).toBe(4)
  })

  it('takes the match played last when two are level, in each of the three lines', () => {
    const matches = [
      scored('Speelronde 1', 3, 1),
      scored('Speelronde 2', 0, 2),
      scored('Speelronde 3', 2, 0),
      scored('Speelronde 4', 1, 3),
      scored('Speelronde 5', 1, 1),
    ]
    const extremes = extremesOf(matches)

    expect(rounds(extremes.biggestWin, extremes.biggestLoss, extremes.mostGoals)).toEqual([
      'Speelronde 3',
      'Speelronde 4',
      'Speelronde 4',
    ])
  })

  it('has no win without a win and no loss without a loss, and a draw is neither', () => {
    expect(rounds(extremesOf([scored('Speelronde 1', 0, 1), scored('Speelronde 2', 2, 2)]).biggestWin)).toEqual([
      undefined,
    ])
    expect(rounds(extremesOf([scored('Speelronde 1', 1, 0), scored('Speelronde 2', 2, 2)]).biggestLoss)).toEqual([
      undefined,
    ])
    expect(
      rounds(
        extremesOf([scored('Speelronde 1', 0, 0)]).biggestWin,
        extremesOf([scored('Speelronde 1', 0, 0)]).biggestLoss,
      ),
    ).toEqual([undefined, undefined])
  })

  it('picks our earliest and our last goal, and counts the stoppage time in the minute', () => {
    const matches = [
      scored('Speelronde 1', 2, 0, [
        goal('Proefman', { minute: 44 }),
        goal('Nepper', { minute: 45, stoppageMinutes: 2 }),
      ]),
      scored('Speelronde 2', 1, 0, [goal('Kopie', { minute: 48 })]),
    ]
    const { earliestGoal, latestGoal } = extremesOf(matches)

    expect([earliestGoal?.goal.player, earliestGoal?.match.round]).toEqual(['Proefman', 'Speelronde 1'])
    expect([latestGoal?.goal.player, latestGoal?.match.round]).toEqual(['Kopie', 'Speelronde 2'])
  })

  it('counts a goal in the stoppage time of minute 90 as the last one, and 45+3 as later than 46', () => {
    const matches = [
      scored('Speelronde 1', 2, 0, [
        goal('Proefman', { minute: 90 }),
        goal('Nepper', { minute: 90, stoppageMinutes: 4 }),
      ]),
      scored('Speelronde 2', 2, 0, [
        goal('Kopie', { minute: 46 }),
        goal('Proefman', { minute: 45, stoppageMinutes: 3 }),
      ]),
    ]

    expect(extremesOf(matches).latestGoal?.goal.player).toBe('Nepper')
    expect(extremesOf(matches.slice(1)).latestGoal?.goal.player).toBe('Proefman')
  })

  it('takes the match played last when two goals are in the same minute', () => {
    const matches = [
      scored('Speelronde 1', 1, 0, [goal('Proefman', { minute: 5 })]),
      scored('Speelronde 2', 1, 0, [goal('Nepper', { minute: 5 })]),
    ]

    expect(extremesOf(matches).earliestGoal?.goal.player).toBe('Nepper')
    expect(extremesOf(matches).latestGoal?.goal.player).toBe('Nepper')
  })

  it('leaves out the goals of the opponent, a goal in extra time and a goal in minute 0', () => {
    const matches = [
      scored('Speelronde 1', 2, 2, [
        goal('Teststraat', { minute: 2, ours: false }),
        goal('Proefman', { minute: 0 }),
        goal('Nepper', { minute: 30 }),
        goal('Kopie', { minute: 105 }),
        goal('Teststraat', { minute: 80, ours: false }),
      ]),
    ]
    const { earliestGoal, latestGoal } = extremesOf(matches)

    expect([earliestGoal?.goal.player, latestGoal?.goal.player]).toEqual(['Nepper', 'Nepper'])
  })

  it('counts an own goal of the opponent as a goal of ours, with the sign that it is one', () => {
    const matches = [scored('Speelronde 1', 1, 0, [goal('Teststraat', { minute: 3, ownGoal: true })])]

    expect(extremesOf(matches).earliestGoal?.goal).toMatchObject({ ours: true, ownGoal: true, player: 'Teststraat' })
  })

  it('takes the goals only from matches whose goals are known, and says how many that are', () => {
    const matches = [
      scored('Speelronde 1', 4, 0),
      scored('Speelronde 2', 0, 0),
      scored('Speelronde 3', 1, 0, [goal('Proefman', { minute: 77 })]),
    ]
    const extremes = extremesOf(matches)

    expect(extremes.known).toBe(2)
    expect(extremes.played).toBe(3)
    expect(extremes.biggestWin?.round).toBe('Speelronde 1')
    expect(extremes.earliestGoal?.match.round).toBe('Speelronde 3')
  })

  it('keeps the three lines of the score and has no goal when no match has its goals', () => {
    const extremes = extremesOf([scored('Speelronde 1', 2, 0), scored('Speelronde 2', 1, 3)])

    expect(extremes).toMatchObject({ earliestGoal: undefined, known: 0, latestGoal: undefined, played: 2 })
    expect(rounds(extremes.biggestWin, extremes.biggestLoss, extremes.mostGoals)).toEqual([
      'Speelronde 1',
      'Speelronde 2',
      'Speelronde 2',
    ])
  })

  it('leaves out a cup tie, a match that is not played and a match without a score', () => {
    const matches = [
      { ...scored('Tweede ronde', 9, 0, [goal('Proefman', { minute: 1 })]), competition: 'KNVB Beker' as const },
      match('Speelronde 5', 'postponed', '2026-08-29'),
      match('Speelronde 6', 'scheduled', '2026-09-05'),
      { ...scored('Speelronde 1', 1, 0), goalsAgainst: null },
    ]

    expect(extremesOf(matches)).toEqual({
      biggestLoss: undefined,
      biggestWin: undefined,
      earliestGoal: undefined,
      known: 0,
      latestGoal: undefined,
      mostGoals: undefined,
      played: 0,
    })
  })

  it('has nothing for no matches', () => {
    expect(extremesOf([])).toEqual({
      biggestLoss: undefined,
      biggestWin: undefined,
      earliestGoal: undefined,
      known: 0,
      latestGoal: undefined,
      mostGoals: undefined,
      played: 0,
    })
  })

  it('shows one match in every line it fits, and does not change the list it is given', () => {
    const matches = [scored('Speelronde 1', 3, 1, [goal('Proefman', { minute: 20 })])]
    const copy = structuredClone(matches)
    const extremes = extremesOf(matches)

    expect(rounds(extremes.biggestWin, extremes.mostGoals, extremes.earliestGoal?.match)).toEqual([
      'Speelronde 1',
      'Speelronde 1',
      'Speelronde 1',
    ])
    expect(matches).toEqual(copy)
  })
})

describe('homeAwayOf: a shoot-out', () => {
  const cup = (penaltiesFor: number, penaltiesAgainst: number): PublicMatch => ({
    ...match('Beker', 'played', '2026-08-01'),
    competition: 'KNVB Beker',
    extraTime: true,
    goalsAgainst: 1,
    goalsFor: 1,
    penaltiesAgainst,
    penaltiesFor,
  })

  it('counts a cup tie won on penalties as a win with its points, and the goals as they were', () => {
    expect(homeAwayOf([cup(4, 3)], 'all').total).toMatchObject({
      drawn: 0,
      goalsAgainst: 1,
      goalsFor: 1,
      lost: 0,
      points: 3,
      won: 1,
    })
  })

  it('counts a cup tie lost on penalties as a loss without points', () => {
    expect(homeAwayOf([cup(3, 4)], 'all').total).toMatchObject({
      drawn: 0,
      goalsAgainst: 1,
      goalsFor: 1,
      lost: 1,
      points: 0,
      won: 0,
    })
  })
})

describe('homeAwayOf', () => {
  const game = (home: boolean, goalsFor: number, goalsAgainst: number, round = 'Speelronde 1'): PublicMatch => ({
    ...match(round, 'played', '2026-08-01'),
    goalsAgainst,
    goalsFor,
    home,
  })
  const matches = [
    game(true, 3, 0, 'Speelronde 1'),
    game(true, 1, 1, 'Speelronde 2'),
    game(true, 0, 2, 'Speelronde 3'),
    game(false, 2, 1, 'Speelronde 4'),
    game(false, 0, 0, 'Speelronde 5'),
  ]

  it('counts the matches at home and away apart, with the points and the goals', () => {
    const { away, home } = homeAwayOf(matches)

    expect(home).toEqual({
      cleanSheets: 1,
      drawn: 1,
      goalsAgainst: 3,
      goalsFor: 4,
      goalsPerMatch: 4 / 3,
      lost: 1,
      played: 3,
      points: 4,
      pointsPerMatch: 4 / 3,
      won: 1,
    })
    expect(away).toEqual({
      cleanSheets: 1,
      drawn: 1,
      goalsAgainst: 1,
      goalsFor: 2,
      goalsPerMatch: 1,
      lost: 0,
      played: 2,
      points: 4,
      pointsPerMatch: 2,
      won: 1,
    })
  })

  it('counts two points for a win when the season gave two', () => {
    const { away, home, total } = homeAwayOf(matches, 'league', 2)

    expect([home.points, away.points, total.points]).toEqual([3, 3, 6])
    expect(total.pointsPerMatch).toBeCloseTo(6 / 5)
  })

  it('gives a total that is home plus away, and that agrees with the results of the season', () => {
    const { away, home, total } = homeAwayOf(matches)
    const results = leagueResultsOf(matches)
    const count = (result: string) => results.filter((item) => item === result).length

    for (const key of [
      'cleanSheets',
      'drawn',
      'goalsAgainst',
      'goalsFor',
      'lost',
      'played',
      'points',
      'won',
    ] as const) {
      expect(total[key]).toBe(home[key] + away[key])
    }
    expect([total.won, total.drawn, total.lost]).toEqual([count('W'), count('G'), count('V')])
    expect(total.points).toBe(count('W') * 3 + count('G'))
    expect(total.pointsPerMatch).toBeCloseTo(8 / 5)
    expect(total.goalsPerMatch).toBeCloseTo(6 / 5)
  })

  it('has zeros and no average for a side that has no match yet', () => {
    const { away, home, total } = homeAwayOf([game(true, 2, 0)])

    expect(away).toEqual({
      cleanSheets: 0,
      drawn: 0,
      goalsAgainst: 0,
      goalsFor: 0,
      goalsPerMatch: undefined,
      lost: 0,
      played: 0,
      points: 0,
      pointsPerMatch: undefined,
      won: 0,
    })
    expect(home.played).toBe(1)
    expect(home.pointsPerMatch).toBe(3)
    expect(total).toEqual(home)
  })

  it('has zeros and no average when there is no match at all', () => {
    const { away, home, total } = homeAwayOf([])

    expect(home).toEqual(away)
    expect(total).toEqual(away)
    expect(total.played).toBe(0)
    expect(total.pointsPerMatch).toBeUndefined()
  })

  it('leaves out a cup tie, a match without a score, and a match that is postponed or still to come', () => {
    const cup: PublicMatch = { ...game(true, 4, 0), competition: 'KNVB Beker' }
    const noScore: PublicMatch = { ...game(false, 0, 0), goalsAgainst: null, goalsFor: null }
    const postponed: PublicMatch = { ...match('Speelronde 6', 'postponed', '2026-09-01'), home: true }
    const scheduled: PublicMatch = { ...match('Speelronde 7', 'scheduled', '2026-09-08'), home: false }

    expect(homeAwayOf([game(true, 1, 0), cup, noScore, postponed, scheduled]).total.played).toBe(1)
  })

  it('counts a match whose goals per player are not known', () => {
    // `game` has no goals in the list, only a score: it still counts.
    expect(homeAwayOf([game(true, 2, 1)]).home).toMatchObject({ goalsAgainst: 1, goalsFor: 2, played: 1, won: 1 })
  })
})

describe('a match on neutral ground (#1855)', () => {
  const game = (extra: Partial<PublicMatch>): PublicMatch =>
    ({
      ...match('Speelronde 1', 'played', '2026-08-01'),
      attendance: 10_000,
      goalsAgainst: 0,
      goalsFor: 1,
      home: true,
      ...extra,
    }) as PublicMatch
  const final = game({ attendance: 45_000, neutral: true, opponent: 'Finalist' })

  it('counts at neither home nor away, but in the total', () => {
    const { away, home, neutral, total } = homeAwayOf([game({ home: true }), game({ home: false }), final])

    expect(home).toMatchObject({ played: 1, won: 1 })
    expect(away).toMatchObject({ played: 1, won: 1 })
    expect(neutral).toBe(1)
    expect(total).toMatchObject({ goalsFor: 3, played: 3, won: 3 })
  })

  it('counts none on neutral ground when nothing carries the mark', () => {
    expect(homeAwayOf([game({ home: false })]).neutral).toBe(0)
  })

  it('is not a home match for the spectators: no bar, no home average, no most at home', () => {
    expect(attendanceOf([game({}), final]).slots.map((slot) => slot.match.opponent)).not.toContain('Finalist')

    const records = attendanceRecordsOf([game({}), final])

    expect(records.mostHome).not.toBe(final)
    expect(records.average).toBe(10_000)
    expect(records.homeKnown).toBe(1)
    // The most spectators over all matches does count it.
    expect(records.mostEver).toBe(final)
  })
})

describe('attendanceOf', () => {
  const home = (attendance: null | number, extra: Partial<PublicMatch> = {}) =>
    ({
      ...match('Speelronde 1', 'played', '2026-08-01'),
      attendance,
      competition: 'Eredivisie',
      home: true,
      ...extra,
    }) as PublicMatch

  it('keeps the order given, and only the home matches that are not cancelled', () => {
    const slots = attendanceOf([
      home(1, { opponent: 'A' }),
      home(2, { home: false, opponent: 'B' }),
      home(3, { opponent: 'C', status: 'cancelled' }),
      home(null, { opponent: 'D', status: 'scheduled' }),
    ]).slots

    expect(slots.map((slot) => slot.match.opponent)).toEqual(['A', 'D'])
    expect(slots.map((slot) => slot.attendance)).toEqual([1, null])
  })

  it('counts the cup and the play-offs only for the choice all', () => {
    const matches = [home(10), home(20, { competition: 'KNVB Beker' })]

    expect(attendanceOf(matches, 'league').slots).toHaveLength(1)
    expect(attendanceOf(matches, 'all').slots).toHaveLength(2)
  })

  it('averages and takes the largest over the numbers above 0, the first match winning a tie', () => {
    const result = attendanceOf([home(0), home(null), home(20000, { opponent: 'A' }), home(20000, { opponent: 'B' })])

    expect(result.average).toBe(20000)
    expect(result.known).toBe(2)
    expect(result.highest?.match.opponent).toBe('A')
  })

  it.each([
    [1, [5000]],
    [6500, [5000, 10000]],
    [14400, [5000, 10000, 15000]],
    [15000, [5000, 10000, 15000]],
    [15001, [10000, 20000]],
    [20000, [10000, 20000]],
    [20001, [10000, 20000, 30000]],
    [27000, [10000, 20000, 30000]],
    [30000, [10000, 20000, 30000]],
    [30001, [15000, 30000, 45000]],
    [45000, [15000, 30000, 45000]],
  ])('has for a largest number of %i at most three equal steps, ending at the top of the scale', (largest, ticks) => {
    expect(attendanceOf([home(largest)])).toMatchObject({ max: ticks.at(-1), ticks })
  })

  it('has no average, largest or scale without a number above 0', () => {
    expect(attendanceOf([home(0), home(null)])).toMatchObject({
      average: undefined,
      highest: undefined,
      known: 0,
      max: 0,
      ticks: [],
    })
  })
})

describe('placePerRoundOf', () => {
  const clubs = [
    'sc Heerenveen',
    ...Array.from({ length: 17 }, (_, index) => `Club ${String(index + 1).padStart(2, '0')}`),
  ]
  const table = [{ pointsDeducted: 0 }]

  /**
   * The nine matches of a round: the clubs meet in pairs (sc Heerenveen and Club 01, Club 02
   * and Club 03, and so on) and every match ends 0-0, except those in `scores`, which give the
   * goals of the home club and the away club by the place of the pair.
   */
  const round = (number: number, scores: Record<number, [number, number]> = {}): PublicLeagueResult[] =>
    Array.from({ length: 9 }, (_, pair) => ({
      awayClub: clubs[pair * 2 + 1]!,
      awayGoals: scores[pair]?.[1] ?? 0,
      homeClub: clubs[pair * 2]!,
      homeGoals: scores[pair]?.[0] ?? 0,
      playedOn: '2026-08-01',
      round: number,
    }))

  it('has no line for a season without results or without a table', () => {
    expect(placePerRoundOf([], table)).toBeUndefined()
    expect(placePerRoundOf(round(1), [])).toBeUndefined()
  })

  it('has no line when the results are not of all clubs', () => {
    expect(placePerRoundOf(round(1).slice(0, 1), table)).toBeUndefined()
  })

  it('has no line for a season in which points were taken off', () => {
    expect(placePerRoundOf(round(1), [{ pointsDeducted: 0 }, { pointsDeducted: 2 }])).toBeUndefined()
  })

  it('counts three points for a win and puts the winner on top, with 34 rounds on the line', () => {
    const places = placePerRoundOf(round(1, { 0: [2, 0] }), table)

    expect(places).toHaveLength(34)
    expect(places?.[0]).toEqual({ points: 3, position: 1, round: 1 })
    expect(places?.slice(1).every((place) => place === null)).toBe(true)
  })

  it('gives a loss no points and a draw one', () => {
    expect(placePerRoundOf(round(1, { 0: [0, 1] }), table)?.[0]).toEqual({ points: 0, position: 18, round: 1 })
    expect(placePerRoundOf(round(1), table)?.[0]?.points).toBe(1)
  })

  it('puts clubs level on points in the order of goal difference, then goals for', () => {
    // We win 1-0. Club 02 wins 3-0 (goal difference +3), Club 04 wins 2-1 (+1, two goals for).
    const places = placePerRoundOf(round(1, { 0: [1, 0], 1: [3, 0], 2: [2, 1] }), table)

    expect(places?.[0]).toEqual({ points: 3, position: 3, round: 1 })
  })

  it('puts clubs level on everything in the order of their name', () => {
    // All nine matches end 0-0, so every club has one point: sc sorts after the Club names.
    expect(placePerRoundOf(round(1), table)?.[0]).toEqual({ points: 1, position: 18, round: 1 })
  })

  it('goes on after a postponed match of other clubs, and marks only the round that misses it', () => {
    // Club 02 wins 3-0 in round 1, and the match of Club 02 in round 2 is postponed.
    const results = [...round(1, { 1: [3, 0] }), ...round(2).filter((_, pair) => pair !== 1), ...round(3)]
    const places = placePerRoundOf(results, table)

    expect(places?.[1]).toEqual({ missing: true, points: 2, position: 17, round: 2 })
    expect(places?.[2]).toEqual({ points: 3, position: 17, round: 3 })
    expect(places?.[0]).not.toHaveProperty('missing')
    expect(places?.[3]).toBeNull()
  })

  it('goes on after a postponed match of ours', () => {
    const places = placePerRoundOf([...round(1), ...round(2).slice(1), ...round(3)], table)

    expect(places?.[1]).toEqual({ missing: true, points: 1, position: 18, round: 2 })
    expect(places?.[2]).toEqual({ points: 2, position: 18, round: 3 })
  })

  it('stops at the last round in which we have a result', () => {
    const places = placePerRoundOf([...round(1), ...round(2).slice(1)], table)

    expect(places?.[0]).not.toBeNull()
    expect(places?.[1]).toBeNull()
  })

  it('gives a place without points for a round before our first result', () => {
    // Our match of round 1 is postponed, and Club 02 loses its match by 0-3.
    const places = placePerRoundOf([...round(1, { 1: [0, 3] }).slice(1), ...round(2)], table)

    // Behind the winner, the 14 clubs with a point and, by name, Club 01 that did not play
    // either; above the loser.
    expect(places?.[0]).toEqual({ missing: true, points: 0, position: 17, round: 1 })
    expect(places?.[1]).toMatchObject({ points: 1, round: 2 })
  })

  it('keeps the clubs that have not played yet in the table', () => {
    // We lose, and the match of Club 02 and Club 03 in round 1 is postponed.
    const results = [...round(1, { 0: [0, 1] }).filter((_, pair) => pair !== 1), ...round(2)]

    // Club 01, the 14 clubs with a point, and Club 02 and Club 03 on goal difference.
    expect(placePerRoundOf(results, table)?.[0]).toEqual({ missing: true, points: 0, position: 18, round: 1 })
  })

  it('has no line for a season without a result of ours', () => {
    const others = round(1).map((result) =>
      result.homeClub === 'sc Heerenveen' ? { ...result, homeClub: 'Club 18' } : result,
    )

    expect(placePerRoundOf(others, table)).toBeUndefined()
  })

  it('counts a match of a later round that was played early in the last place only', () => {
    // Club 02 has already played its match of round 5, and won it.
    const early = round(5, { 1: [3, 0] })[1]!
    const places = placePerRoundOf([...round(1), ...round(2), early], table)

    expect(places?.[0]).toEqual({ points: 1, position: 18, round: 1 })
    expect(places?.[1]).toEqual({ points: 2, position: 17, round: 2 })
    expect(places?.[4]).toBeNull()
  })

  it('counts a postponed match in its own round once it has been played', () => {
    const played = { ...round(2)[0]!, homeGoals: 1, playedOn: '2026-12-01' }
    const places = placePerRoundOf([...round(1), ...round(2).slice(1), played, ...round(3)], table)

    expect(places?.slice(0, 3).map((place) => place?.round)).toEqual([1, 2, 3])
    expect(places?.[1]?.points).toBe(4)
  })

  it('counts a club that changed its name in the season as one club, with the identity of the club', () => {
    // Club 02 plays under its old name in round 1 and its new name in round 2, and wins both.
    const renamed = (number: number, name: string) =>
      round(number, { 0: [0, 0], 1: [3, 0] }).map((result) =>
        result.homeClub === 'Club 02' ? { ...result, homeClub: name } : result,
      )
    const results = [...renamed(1, 'Club 02'), ...renamed(2, 'Nieuwe Club 02'), ...round(3)]
    const identityOf = (name: string) => (name.endsWith('Club 02') ? 'club-2' : name)

    // Under two names the club has three points twice, and we are one place lower.
    expect(placePerRoundOf(results, table)?.[1]).toEqual({ points: 2, position: 18, round: 2 })
    expect(placePerRoundOf(results, table, identityOf)?.[1]).toEqual({ points: 2, position: 17, round: 2 })
  })

  it('has no place after the last round of a season that is going on', () => {
    const places = placePerRoundOf([...round(1), ...round(2)], table)

    expect(places?.filter((place) => place !== null)).toHaveLength(2)
  })
})

describe('goalHref and scorerLine', () => {
  const person = { personFamilyName: 'Proefman', personGivenName: 'Piet', personId: 4 }

  it('gives a goal of ours by a person with a page the address of his page', () => {
    expect(scorerLine(goal('Proefman', { ...person, personSlug: 'piet-proefman' })).href).toBe('/spelers/piet-proefman')
  })

  it('gives no address to a goal of the opponent, or to a person without a page', () => {
    expect(goalHref(goal('Voorbeeld', { ours: false, personSlug: 'piet-proefman' }))).toBeUndefined()
    expect(scorerLine(goal('Proefman', { ...person, personSlug: null }))).not.toHaveProperty('href')
  })

  it('keeps the address in the list of scorers', () => {
    const matches = [played([goal('Proefman', { ...person, personSlug: 'piet-proefman' })])]

    expect(topScorersOf(matches)[0]?.href).toBe('/spelers/piet-proefman')
  })
})

describe('recordsOf', () => {
  // Scores one after the other, each in a season of its own days.
  const run = (scores: [number, number, string][], extra: Partial<PublicMatch> = {}) =>
    scores.map(([goalsFor, goalsAgainst, season], index) => ({
      ...match(`Speelronde ${index + 1}`, 'played', `2026-08-${String(index + 1).padStart(2, '0')}`),
      clubName: null,
      clubSlug: null,
      goalsAgainst,
      goalsFor,
      opponentCountry: null,
      season,
      ...extra,
    }))

  it('has the longest run without a loss and without a win, with the seasons it ran over', () => {
    // W W G L G L L: unbeaten for 3 over 2 seasons; winless for 5 from the third match.
    const matches = run([
      [1, 0, '1998/99'],
      [2, 0, '1998/99'],
      [1, 1, '1999/00'],
      [0, 1, '1999/00'],
      [0, 0, '1999/00'],
      [0, 3, '2000/01'],
      [1, 2, '2000/01'],
    ])
    const { unbeaten, winless } = recordsOf(matches)

    expect(unbeaten).toEqual({ length: 3, seasons: { from: '1998/99', to: '1999/00' } })
    expect(winless).toEqual({ length: 5, seasons: { from: '1999/00', to: '2000/01' } })
  })

  it('lets the earlier of two runs of the same length stay the record', () => {
    const matches = run([
      [1, 0, '2001/02'],
      [0, 1, '2001/02'],
      [1, 0, '2002/03'],
      [0, 1, '2002/03'],
    ])

    expect(recordsOf(matches).unbeaten).toEqual({ length: 1, seasons: { from: '2001/02', to: '2001/02' } })
  })

  it('counts the matches the choice counts, so a cup tie breaks no league streak', () => {
    const matches = [
      ...run([[1, 0, '2001/02']]),
      ...run([[0, 5, '2001/02']], { competition: 'KNVB Beker', matchDate: '2026-08-05' }),
      ...run([[2, 0, '2001/02']], { matchDate: '2026-08-10' }),
    ]

    expect(recordsOf(matches, 'league').unbeaten?.length).toBe(2)
    expect(recordsOf(matches, 'all').unbeaten?.length).toBe(1)
  })

  it('counts the matches a shoot-out decided, and the ones we won', () => {
    const matches = [
      ...run([[1, 1, '2001/02']], { competition: 'KNVB Beker', penaltiesAgainst: 3, penaltiesFor: 4 }),
      ...run([[0, 0, '2001/02']], {
        competition: 'KNVB Beker',
        matchDate: '2026-08-07',
        penaltiesAgainst: 5,
        penaltiesFor: 4,
      }),
      ...run([[2, 1, '2001/02']], { matchDate: '2026-08-14' }),
    ]

    expect(recordsOf(matches).shootOuts).toEqual({ total: 2, won: 1 })
    expect(recordsOf(matches).played).toBe(3)
  })

  it('has nothing without a played match', () => {
    expect(recordsOf([])).toEqual({
      played: 0,
      shootOuts: { total: 0, won: 0 },
      unbeaten: undefined,
      winless: undefined,
    })
  })
})

describe('winStreaksOf', () => {
  // A match for each letter, W a win, D a draw and L a loss, a day apart from `first`.
  const games = (letters: string, season = '2001/02', first = 1, extra: Partial<PublicMatch> = {}): AllMatch[] =>
    [...letters].map((letter, index) => ({
      ...match(`Speelronde ${first + index}`, 'played', `2026-01-01`),
      clubName: null,
      clubSlug: null,
      goalsAgainst: letter === 'W' ? 0 : 1,
      goalsFor: letter === 'L' ? 0 : 1,
      matchDate: new Date(Date.UTC(2001, 0, first + index)).toISOString().slice(0, 10),
      opponentCountry: null,
      season,
      ...extra,
    }))

  // Each series as its length and the day of its first match.
  const shapeOf = (matches: AllMatch[], choice: CompetitionChoice = 'all') =>
    winStreaksOf(matches, choice).map(({ matches: wins }) => `${wins.length} ${wins[0]?.matchDate}`)

  it('has the record alone with every series of the length after it, the newest first', () => {
    expect(shapeOf(games('WWLWWWLWWLW'))).toEqual(['3 2001-01-04', '2 2001-01-08', '2 2001-01-01'])
  })

  it('has every series as long as a shared record, and none of the length after it', () => {
    expect(shapeOf(games('WWWLWWLWWWD'))).toEqual(['3 2001-01-08', '3 2001-01-01'])
  })

  it('counts a shoot-out won as a win, and a shoot-out lost as no win', () => {
    const matches = [
      ...games('W'),
      ...games('D', '2001/02', 2, { competition: 'KNVB Beker', penaltiesAgainst: 3, penaltiesFor: 4 }),
      ...games('WW', '2001/02', 3),
      ...games('D', '2001/02', 5, { competition: 'KNVB Beker', penaltiesAgainst: 5, penaltiesFor: 4 }),
      ...games('W', '2001/02', 6),
    ]

    expect(shapeOf(matches)).toEqual(['4 2001-01-01'])
  })

  it('skips a match without a score, so it does not break a series', () => {
    const matches = [
      ...games('W'),
      ...games('W', '2001/02', 2, { goalsAgainst: null, goalsFor: null, status: 'result_unknown' }),
      ...games('W', '2001/02', 3),
      ...games('L', '2001/02', 4),
    ]

    expect(winStreaksOf(matches).map(({ matches: wins }) => wins.map((win) => win.matchDate))).toEqual([
      ['2001-01-01', '2001-01-03'],
    ])
  })

  it('runs a series over two seasons, keeping the season of each match', () => {
    const matches = [...games('LWW', '2001/02'), ...games('WL', '2002/03', 4)]

    expect(winStreaksOf(matches)[0]?.matches.map(({ season }) => season)).toEqual(['2001/02', '2001/02', '2002/03'])
  })

  it('says a series still runs when it ends with the latest played match of the choice', () => {
    const later = games('W', '2001/02', 9, { goalsAgainst: null, goalsFor: null, status: 'scheduled' })

    expect(winStreaksOf([...games('WWLWW'), ...later]).map(({ running }) => running)).toEqual([true, false])
    expect(winStreaksOf(games('WWLWWL')).map(({ running }) => running)).toEqual([false, false])
  })

  it('counts the matches of the choice, so a cup tie breaks no series of the league', () => {
    const matches = [
      ...games('W'),
      ...games('L', '2001/02', 2, { competition: 'KNVB Beker' }),
      ...games('W', '2001/02', 3),
    ]

    expect(shapeOf(matches, 'league')).toEqual(['2 2001-01-01'])
    expect(shapeOf(matches, 'all')).toEqual([])
  })

  it('has nothing without two wins in a row', () => {
    expect(winStreaksOf(games('WLWDW'))).toEqual([])
    expect(winStreaksOf([])).toEqual([])
  })

  it('has the longest series of one season as long as Gewonnen of streaksOf', () => {
    const matches = games('WWDWWWWLWWWD')
    const won = streaksOf(matches, 'league').streaks.find(({ label }) => label === 'Gewonnen')

    expect(won?.longest).toBe(4)
    expect(winStreaksOf(matches, 'league')[0]?.matches).toHaveLength(won?.longest ?? 0)
  })
})

describe('attendanceRecordsOf', () => {
  const at = (attendance: null | number, extra: Partial<PublicMatch> = {}) =>
    ({ ...match('Speelronde 1', 'played', '2026-08-01'), attendance, ...extra }) as PublicMatch

  it('has the match with the most visitors, home or away, the most at home and the average at home', () => {
    const away = at(54_000, { home: false, opponent: 'Ajax' })
    const full = at(27_000, { opponent: 'PSV' })
    const records = attendanceRecordsOf([at(20_000), full, away, at(null), at(0)])

    expect(records.mostEver).toBe(away)
    expect(records.mostHome).toBe(full)
    expect(records.average).toBe(23_500)
    expect(records).toMatchObject({ homeKnown: 2, known: 3, played: 5 })
  })

  it('keeps the first match played when two have the same number', () => {
    const first = at(10_000, { opponent: 'A' })

    expect(attendanceRecordsOf([first, at(10_000, { opponent: 'B' })]).mostEver).toBe(first)
  })

  it('leaves out a match that is not played and one the choice does not count', () => {
    const records = attendanceRecordsOf(
      [at(90_000, { status: 'scheduled' }), at(30_000, { competition: 'KNVB Beker' }), at(12_000)],
      'league',
    )

    expect(records.mostEver?.attendance).toBe(12_000)
    expect(records.played).toBe(1)
  })

  it('has no record without a number', () => {
    expect(attendanceRecordsOf([at(null)])).toMatchObject({ average: undefined, known: 0, mostEver: undefined })
  })
})

describe('attendanceBySeasonOf', () => {
  /** Home matches of one season, each with its number of visitors, or `null` without one. */
  const homeIn = (season: string, crowds: (null | number)[], extra: Partial<AllMatch> = {}) =>
    crowds.map(
      (attendance) =>
        ({
          ...match('Speelronde 1', 'played', '2026-08-01'),
          attendance,
          competition: 'Eredivisie',
          home: true,
          season,
          ...extra,
        }) as AllMatch,
    )
  const averagesOf = (matches: AllMatch[]) =>
    attendanceBySeasonOf(matches).rows.map(({ average, season, tooFew }) => [season, average, tooFew])

  it('averages the home matches of each season with a number, the oldest season first', () => {
    const matches = [
      ...homeIn('2001/02', [10_000, 20_000, 16_000, 14_001]),
      ...homeIn('2000/01', [8000]),
      ...homeIn('2001/02', [90_000], { home: false }),
      ...homeIn('2001/02', [null], { status: 'scheduled' }),
    ]

    expect(averagesOf(matches)).toEqual([
      ['2000/01', 8000, false],
      ['2001/02', 15_000, false],
    ])
  })

  it('has no average for a season with fewer than 3 of 4 known home matches', () => {
    const matches = [
      ...homeIn('2000/01', [10_000, 10_000, 10_000, null]),
      ...homeIn('2001/02', [10_000, 10_000, null, null]),
      ...homeIn('2002/03', [10_000, 10_000, null]),
      ...homeIn('2003/04', [null]),
    ]

    expect(averagesOf(matches)).toEqual([
      ['2000/01', 10_000, false],
      ['2001/02', undefined, true],
      ['2002/03', undefined, true],
      ['2003/04', undefined, true],
    ])
  })

  it('counts a match without an audience as known, and leaves it out of the average', () => {
    const matches = [...homeIn('2019/20', [0, 0, 0, 0]), ...homeIn('2020/21', [0, 0, 0, 4000, 4500, null])]

    expect(averagesOf(matches)).toEqual([
      ['2019/20', undefined, false],
      ['2020/21', 4250, false],
    ])
    // A match without a number is not one without an audience.
    expect(attendanceBySeasonOf(matches).rows.map(({ crowdless }) => crowdless)).toEqual([4, 3])
  })

  it('keeps a season without a home match of the choice, which is not one we know too little of', () => {
    const matches = [
      ...homeIn('2000/01', [10_000]),
      ...homeIn('2001/02', [12_000], { competition: 'KNVB Beker' }),
      ...homeIn('2002/03', [14_000], { home: false }),
    ]

    expect(attendanceBySeasonOf(matches, 'cup').rows).toEqual([
      { average: undefined, crowdless: 0, played: 0, season: '2000/01', tooFew: false },
      { average: 12_000, crowdless: 0, played: 1, season: '2001/02', tooFew: false },
      { average: undefined, crowdless: 0, played: 0, season: '2002/03', tooFew: false },
    ])
  })

  it('has the scale of the chart of one season, reaching the largest average', () => {
    const matches = [...homeIn('2000/01', [8000]), ...homeIn('2001/02', [30_000, 18_000])]

    expect(attendanceBySeasonOf(matches)).toMatchObject({ max: 30_000, ticks: [10_000, 20_000, 30_000] })
  })

  it('has no scale without a single average', () => {
    expect(attendanceBySeasonOf([...homeIn('2000/01', [null]), ...homeIn('2001/02', [0])])).toMatchObject({
      max: 0,
      ticks: [],
    })
  })
})
