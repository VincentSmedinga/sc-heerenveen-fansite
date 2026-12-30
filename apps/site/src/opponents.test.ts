import type { NamePeriodLine } from '@fansite/db/club-name-periods'
import type { PublicClubMatch, PublicClubRecord, PublicMatch } from '@fansite/db/queries'
import type { StadiumLine } from '@fansite/db/stadiums'

import { seasonOf } from '@fansite/db/season'
import { describe, expect, it } from 'vitest'

import type { FinalPlace } from './matches'

import { overviewOf } from './matches'
import {
  clubAttendanceOf,
  clubKeysOf,
  clubNamesOf,
  clubNameViewsOf,
  clubPlacesOf,
  clubQuery,
  clubScorersAddress,
  clubScorersMinimum,
  clubShortcutsOf,
  daysBetween,
  earlierNames,
  hardestOf,
  hasBothVenues,
  hasClubScorers,
  hasTimeline,
  lastResultsOf,
  lastWinsOf,
  meetingsOf,
  parseVenue,
  pointsOf,
  seasonsOf,
  stadiumsOf,
  stadiumViewsOf,
  summaryOf,
  tallyOf,
  timelineOf,
  topPointsOf,
  upcomingOf,
  venueMatchesOf,
} from './opponents'

let id = 0

/** A match against the club, played at home in the Eredivisie unless `more` says otherwise. */
function match(ours: null | number, theirs: null | number, more: Partial<PublicClubMatch> = {}): PublicClubMatch {
  id += 1

  return {
    afterNinetyAgainst: null,
    afterNinetyFor: null,
    attendance: null,
    competition: 'Eredivisie',
    dataSource: 'wikipedia',
    dateText: null,
    extraTime: false,
    goals: [],
    goalsAgainst: theirs,
    goalsFor: ours,
    home: true,
    id,
    kickoffAt: null,
    matchDate: '2026-10-24',
    neutral: false,
    note: null,
    opponent: 'Testclub',
    penaltiesAgainst: null,
    penaltiesFor: null,
    round: `Speelronde ${id}`,
    season: '2026/27',
    stadium: null,
    status: 'played',
    ...more,
  }
}

/** The newest first, as `listClubMatches` gives them: home and away, the league and the cup. */
const matches: PublicClubMatch[] = [
  match(0, 3, { competition: 'KNVB Beker', home: false, matchDate: '2026-09-20', season: '2026/27' }),
  match(2, 2, { home: false, matchDate: '2025-12-14', season: '2025/26' }),
  match(1, 1, {
    competition: 'KNVB Beker',
    matchDate: '2025-10-30',
    penaltiesAgainst: 2,
    penaltiesFor: 4,
    season: '2025/26',
  }),
  match(4, 1, { matchDate: '2025-04-06', season: '2024/25' }),
  match(null, null, { matchDate: '2025-01-12', season: '2024/25', status: 'scheduled' }),
  match(1, 0, { home: false, matchDate: '2024-11-02', season: '2024/25' }),
  match(0, 1, { matchDate: '2023-10-01', season: '2023/24' }),
  match(5, 1, { home: false, matchDate: '2022-03-05', season: '2021/22' }),
]

describe('meetingsOf', () => {
  it('keeps the played matches with a score, in the order given, for all the matches', () => {
    const all = meetingsOf(matches, 'all')

    expect(all).toHaveLength(7)
    expect(all.map((meeting) => meeting.matchDate)).toEqual(
      matches.filter((item) => item.status === 'played').map((item) => item.matchDate),
    )
  })

  it('does not count a cancelled match, in the record or in the latest five', () => {
    const cancelled = match(0, 0, { goalsAgainst: null, goalsFor: null, status: 'cancelled' })
    const played = [match(1, 0), match(2, 0), match(3, 0), match(0, 1), match(0, 0)]
    const meetings = meetingsOf([cancelled, ...played], 'all')

    expect(meetings).toEqual(played)
    expect(tallyOf(meetings)).toMatchObject({ played: 5 })
    expect(lastResultsOf(meetingsOf([cancelled, ...played.slice(0, 4)], 'all'))).toBeUndefined()
  })

  it('keeps only the Eredivisie for the league', () => {
    const league = meetingsOf(matches, 'league')

    expect(league).toHaveLength(5)
    expect(league.every((meeting) => meeting.competition === 'Eredivisie')).toBe(true)
  })

  it('leaves out a match that is played but has no score', () => {
    expect(meetingsOf([match(null, null)], 'all')).toEqual([])
  })
})

describe('clubScorersAddress', () => {
  it('is the page of the club with one word behind it', () => {
    expect(clubScorersAddress('rkc-waalwijk')).toBe('/tegenstanders/rkc-waalwijk/doelpuntenmakers')
  })
})

describe('hasClubScorers', () => {
  const played = (count: number) => Array.from({ length: count }, () => match(1, 0))

  it('has the card from five played matches with a result, and not with four or fewer', () => {
    expect(clubScorersMinimum).toBe(5)
    expect(hasClubScorers(played(4))).toBe(false)
    expect(hasClubScorers(played(5))).toBe(true)
    expect(hasClubScorers(played(6))).toBe(true)
  })

  it('does not count a match still to be played, a cancelled one or one without a result', () => {
    const notCounted = [
      match(null, null, { status: 'scheduled' }),
      match(null, null, { status: 'postponed' }),
      match(0, 0, { goalsAgainst: null, goalsFor: null, status: 'cancelled' }),
      match(null, null),
    ]

    expect(hasClubScorers([...played(4), ...notCounted])).toBe(false)
    expect(hasClubScorers([...played(5), ...notCounted])).toBe(true)
  })

  it('counts every competition, so it does not depend on the choice of the visitor', () => {
    const mixed = [...played(3), match(0, 1, { competition: 'KNVB Beker' }), match(2, 2, { competition: 'KNVB Beker' })]

    expect(meetingsOf(mixed, 'league')).toHaveLength(3)
    expect(hasClubScorers(mixed)).toBe(true)
  })
})

describe('lastResultsOf', () => {
  it('gives the latest five as W, G and V from our side, the oldest first and the newest last', () => {
    // The newest first: V (cup), G (league), W (cup, level after extra time, won on
    // penalties), W, W.
    expect(lastResultsOf(meetingsOf(matches, 'all').slice(0, 5))).toEqual(['W', 'W', 'W', 'G', 'V'])
  })

  it('leaves older meetings out when there are more than five', () => {
    expect(lastResultsOf(meetingsOf(matches, 'all'))).toEqual(['W', 'W', 'W', 'G', 'V'])
  })

  it('counts a cup tie that a shoot-out decided after a level score as a win or a loss', () => {
    const league = meetingsOf(matches, 'league').slice(1, 5)
    const cup = (penaltiesFor: number, penaltiesAgainst: number) =>
      meetingsOf([match(1, 1, { competition: 'KNVB Beker', penaltiesAgainst, penaltiesFor })], 'all')

    expect(lastResultsOf([...cup(3, 5), ...league])?.at(-1)).toBe('V')
    expect(lastResultsOf([...cup(5, 3), ...league])?.at(-1)).toBe('W')
  })

  it('has no row for four meetings, and one for five', () => {
    const meetings = meetingsOf(matches, 'all')

    expect(lastResultsOf(meetings.slice(0, 4))).toBeUndefined()
    expect(lastResultsOf(meetings.slice(0, 5))).toHaveLength(5)
    expect(lastResultsOf([])).toBeUndefined()
  })

  it('only counts the meetings of the choice it is given', () => {
    // Five in the league: 2-2, 4-1, 1-0, 0-1, 5-1 (newest first).
    expect(lastResultsOf(meetingsOf(matches, 'league'))).toEqual(['W', 'V', 'W', 'W', 'G'])
    expect(lastResultsOf(meetingsOf(matches, 'all'))).toEqual(['W', 'W', 'W', 'G', 'V'])
  })
})

describe('tallyOf', () => {
  it('counts a cup tie that a shoot-out decided after a level score as a win or a loss', () => {
    const cup = (penaltiesFor: number, penaltiesAgainst: number) =>
      meetingsOf([match(1, 1, { competition: 'KNVB Beker', penaltiesAgainst, penaltiesFor })], 'all')

    // The goals stay 1-1 in both: only the result follows the shoot-out.
    expect(tallyOf(meetingsOf([matches[2] as PublicClubMatch], 'all'))).toEqual({
      drawn: 0,
      goalsAgainst: 1,
      goalsFor: 1,
      lost: 0,
      played: 1,
      won: 1,
    })
    expect(tallyOf(cup(3, 5))).toEqual({ drawn: 0, goalsAgainst: 1, goalsFor: 1, lost: 1, played: 1, won: 0 })
  })

  it('is all zeros without a meeting', () => {
    expect(tallyOf([])).toEqual({ drawn: 0, goalsAgainst: 0, goalsFor: 0, lost: 0, played: 0, won: 0 })
  })
})

describe.each([['all' as const], ['league' as const]])('summaryOf, for the choice %s', (choice) => {
  const summary = summaryOf(meetingsOf(matches, choice))

  it('has a total that is the home matches and the away matches together', () => {
    for (const key of ['drawn', 'goalsAgainst', 'goalsFor', 'lost', 'played', 'won'] as const) {
      expect(summary.total[key]).toBe(summary.home[key] + summary.away[key])
    }
  })

  it.each([['total'], ['home'], ['away']] as const)('has won, drawn and lost that add up to played for %s', (side) => {
    const tally = summary[side]

    expect(tally.won + tally.drawn + tally.lost).toBe(tally.played)
  })

  it('has the biggest win and the biggest loss by the difference in goals', () => {
    expect(summary.biggestWin?.goalsFor).toBe(5)
    expect(summary.biggestWin?.goalsAgainst).toBe(1)
    expect(summary.biggestLoss).toBeDefined()
  })
})

describe('summaryOf and a match on neutral ground (#1855)', () => {
  const final = match(2, 0, { neutral: true })
  const summary = summaryOf(meetingsOf([match(1, 0), match(0, 1, { home: false }), final], 'all'))

  it('counts it in the total and counts it neither at home nor away', () => {
    expect(summary.total.played).toBe(3)
    expect(summary.home.played).toBe(1)
    expect(summary.away.played).toBe(1)
    expect(summary.neutral).toMatchObject({ goalsFor: 2, played: 1, won: 1 })
  })
})

describe('summaryOf', () => {
  it('counts the cup in the choice all and not in the league', () => {
    expect(summaryOf(meetingsOf(matches, 'all')).total.played).toBe(7)
    expect(summaryOf(meetingsOf(matches, 'league')).total.played).toBe(5)
  })

  it('has the biggest loss in the cup for all and in the league for the league', () => {
    expect(summaryOf(meetingsOf(matches, 'all')).biggestLoss).toMatchObject({
      competition: 'KNVB Beker',
      goalsAgainst: 3,
    })
    expect(summaryOf(meetingsOf(matches, 'league')).biggestLoss).toMatchObject({
      competition: 'Eredivisie',
      goalsAgainst: 1,
    })
  })

  it('takes the later match when two are equally big, as the card Uitschieters does', () => {
    const earlier = match(3, 0, { matchDate: '2020-01-01' })
    const later = match(3, 0, { matchDate: '2024-01-01' })

    // The newest first: the later match comes first in the list.
    expect(summaryOf(meetingsOf([later, earlier], 'all')).biggestWin).toBe(later)
  })

  it('takes the win and the loss with the most goals when the goal difference is level', () => {
    // The newest first, so the date would pick 3–0 and 0–5.
    const smallWin = match(3, 0, { matchDate: '2024-04-01' })
    const smallLoss = match(0, 5, { matchDate: '2024-03-01' })
    const bigWin = match(4, 1, { matchDate: '2001-02-01' })
    const bigLoss = match(3, 8, { matchDate: '1993-01-01' })
    const summary = summaryOf(meetingsOf([smallWin, smallLoss, bigWin, bigLoss], 'all'))

    expect(summary.biggestWin).toBe(bigWin)
    expect(summary.biggestLoss).toBe(bigLoss)
  })

  it('has no biggest win or loss in a record of draws', () => {
    const summary = summaryOf(meetingsOf([match(1, 1), match(0, 0, { home: false })], 'all'))

    expect(summary.biggestWin).toBeUndefined()
    expect(summary.biggestLoss).toBeUndefined()
    expect(summary.total.drawn).toBe(2)
  })

  it('has a side with no match at all as zeros', () => {
    const summary = summaryOf(meetingsOf([match(2, 0)], 'all'))

    expect(summary.away).toEqual({ drawn: 0, goalsAgainst: 0, goalsFor: 0, lost: 0, played: 0, won: 0 })
    expect(summary.home.played).toBe(1)
  })
})

describe('earlierNames', () => {
  const line = (name: string, extra: Partial<NamePeriodLine> = {}): NamePeriodLine => ({
    name,
    note: null,
    startDay: null,
    startSeason: null,
    ...extra,
  })

  it('names the names before the one of now, each with its period', () => {
    expect(earlierNames([line('FC Zwolle'), line('PEC Zwolle', { startSeason: '2012/13' })], 'PEC Zwolle')).toBe(
      'FC Zwolle t/m 2011/12',
    )
  })

  it('has the period of a name in the middle, of one season and of more seasons, and of a day', () => {
    const names = [
      line('Een'),
      line('Twee', { startSeason: '2005/06' }),
      line('Drie', { startSeason: '2006/07' }),
      line('Vier', { startDay: '2010-03-01' }),
      line('Vijf', { startSeason: '2012/13' }),
    ]

    expect(earlierNames(names, 'Vijf')).toBe(
      'Een t/m 2004/05, Twee 2005/06, Drie 2006/07 tot 1 mrt 2010, Vier 1 mrt 2010 t/m 2011/12',
    )
  })

  it('says nothing for a club without a list or with one name, and keeps a changed heading apart', () => {
    expect(earlierNames([], 'Be Quick')).toBeUndefined()
    expect(earlierNames([line('Be Quick')], 'Be Quick')).toBeUndefined()
    expect(earlierNames([line('Oud'), line('Nieuw', { startSeason: '2020/21' })], 'Heel Nieuw')).toBe(
      'Oud t/m 2019/20, Nieuw vanaf 2020/21',
    )
  })

  it('takes the last name of the list for the heading whatever the capitals, accents and punctuation', () => {
    expect(earlierNames([line('Oud'), line('N.E.C.', { startSeason: '2020/21' })], 'NEC')).toBe('Oud t/m 2019/20')
  })
})

describe('clubNameViewsOf', () => {
  it('has the name, the period and the note of each line, and nothing for fewer than two names', () => {
    const lines: NamePeriodLine[] = [
      { name: 'Oud', note: null, startDay: null, startSeason: null },
      { name: 'Nieuw', note: 'Een toelichting.', startDay: null, startSeason: '2020/21' },
    ]

    expect(clubNameViewsOf(lines)).toEqual([
      { name: 'Oud', note: undefined, period: 't/m 2019/20' },
      { name: 'Nieuw', note: 'Een toelichting.', period: 'vanaf 2020/21' },
    ])
    expect(clubNameViewsOf([lines[1]!])).toEqual([])
    expect(clubNameViewsOf([])).toEqual([])
  })
})

describe('seasonsOf', () => {
  it('gives each season once, the newest first', () => {
    expect(seasonsOf(matches)).toEqual(['2026/27', '2025/26', '2024/25', '2023/24', '2021/22'])
  })
})

describe('stadiumsOf', () => {
  /** A league match we played away, at the stadium the club had on that day. */
  const visit = (matchDate: string, stadium: null | string, more: Partial<PublicClubMatch> = {}) =>
    match(1, 0, { home: false, matchDate, stadium, ...more })

  it('gives the one name of a club that never changed, from the first to the last visit', () => {
    const visits = [
      visit('2025-03-01', 'Stadion Test', { season: '2024/25' }),
      visit('2022-10-02', 'Stadion Test', { season: '2022/23' }),
    ]

    expect(stadiumsOf(visits)).toEqual([{ firstSeason: '2022/23', lastSeason: '2024/25', name: 'Stadion Test' }])
  })

  it('gives the names in the order of the matches, whatever the order they come in', () => {
    const visits = [
      visit('2026-02-01', 'Nieuwe Arena', { season: '2025/26' }),
      visit('2024-11-10', 'Nieuwe Arena', { season: '2024/25' }),
      visit('2023-04-02', 'Oud Stadion', { season: '2022/23' }),
      visit('2021-09-12', 'Oud Stadion', { season: '2021/22' }),
    ]

    expect(stadiumsOf(visits)).toEqual([
      { firstSeason: '2021/22', lastSeason: '2022/23', name: 'Oud Stadion' },
      { firstSeason: '2024/25', lastSeason: '2025/26', name: 'Nieuwe Arena' },
    ])
  })

  it('puts the kick-off in order when two matches have the same day', () => {
    const visits = [
      visit('2025-05-04', 'Late Naam', { kickoffAt: new Date('2025-05-04T18:00:00Z') }),
      visit('2025-05-04', 'Vroege Naam', { kickoffAt: new Date('2025-05-04T12:00:00Z') }),
    ]

    expect(stadiumsOf(visits).map((stadium) => stadium.name)).toEqual(['Vroege Naam', 'Late Naam'])
  })

  it('gives a name that returns as a line of its own', () => {
    const visits = [
      visit('2024-01-01', 'A', { season: '2023/24' }),
      visit('2023-01-01', 'B', { season: '2022/23' }),
      visit('2022-01-01', 'A', { season: '2021/22' }),
    ]

    expect(stadiumsOf(visits)).toEqual([
      { firstSeason: '2021/22', lastSeason: '2021/22', name: 'A' },
      { firstSeason: '2022/23', lastSeason: '2022/23', name: 'B' },
      { firstSeason: '2023/24', lastSeason: '2023/24', name: 'A' },
    ])
  })

  it('leaves out a cup tie and a play-off, which can be at a neutral ground', () => {
    const visits = [
      visit('2025-05-17', 'Neutraal Stadion', { competition: 'KNVB Beker' }),
      visit('2025-05-10', 'Play-offstadion', { competition: 'Play-offs Conference League' }),
      visit('2025-03-01', 'Stadion Test'),
    ]

    expect(stadiumsOf(visits).map((stadium) => stadium.name)).toEqual(['Stadion Test'])
  })

  it('leaves out the matches we played at home, where the stadium is ours', () => {
    expect(stadiumsOf([match(2, 0, { stadium: 'Abe Lenstra Stadion' })])).toEqual([])
  })

  it('leaves out a match that is not played, and a match without a stadium', () => {
    const visits = [
      visit('2026-04-04', 'Komend Stadion', { goalsAgainst: null, goalsFor: null, status: 'scheduled' }),
      visit('2026-03-03', 'Uitgesteld Stadion', { goalsAgainst: null, goalsFor: null, status: 'postponed' }),
      visit('2025-03-01', null),
      visit('2025-02-01', '  '),
    ]

    expect(stadiumsOf(visits)).toEqual([])
  })

  it('counts a stopped match for where it began: it is a played match with the stadium of the club', () => {
    // The match was stopped in minute 82 and finished in another stadium; the match keeps the
    // stadium where it began (see `matches.note`).
    const stopped = visit('2025-10-19', 'Stadion Test', { goalsAgainst: 0, goalsFor: 6, season: '2025/26' })

    expect(stadiumsOf([stopped])).toEqual([{ firstSeason: '2025/26', lastSeason: '2025/26', name: 'Stadion Test' }])
  })

  it('takes spellings that differ in capitals, spaces or hyphens for one name, as the first match wrote it', () => {
    const visits = [
      visit('2026-02-01', 'stadion  de-kuip', { season: '2025/26' }),
      visit('2025-02-01', 'Stadion de kuip', { season: '2024/25' }),
      visit('2024-02-01', 'Stadion De Kuip', { season: '2023/24' }),
    ]

    expect(stadiumsOf(visits)).toEqual([{ firstSeason: '2023/24', lastSeason: '2025/26', name: 'Stadion De Kuip' }])
  })

  it('keeps two names that may be one, such as one with "Stadion" in front', () => {
    const visits = [visit('2025-02-01', 'Galgenwaard'), visit('2024-02-01', 'Stadion Galgenwaard')]

    expect(stadiumsOf(visits).map((stadium) => stadium.name)).toEqual(['Stadion Galgenwaard', 'Galgenwaard'])
  })

  it('gives an empty list for a club we never visited in the league', () => {
    expect(stadiumsOf([])).toEqual([])
    expect(stadiumsOf(matches.filter((item) => item.competition === 'KNVB Beker'))).toEqual([])
  })
})

describe('stadiumViewsOf', () => {
  const visit = (matchDate: string, stadium: string, season: string) =>
    match(1, 0, { home: false, matchDate, season, stadium })
  const visits = [visit('2022-10-02', 'Oud Stadion', '2022/23'), visit('2024-11-10', 'Nieuwe Arena', '2024/25')]
  const own = (name: string, more: Partial<StadiumLine> = {}): StadiumLine => ({
    name,
    note: null,
    startDay: null,
    startSeason: null,
    ...more,
  })

  it('gives what the matches say, with their periods, for a club without a list of its own', () => {
    expect(stadiumViewsOf([], visits)).toEqual([
      { name: 'Oud Stadion', period: 't/m 2022/23' },
      { name: 'Nieuwe Arena', period: 'vanaf 2024/25' },
    ])
  })

  it('gives a list of one line as the name alone, whatever the matches say', () => {
    expect(stadiumViewsOf([own('Eigen Stadion')], visits)).toEqual([
      { name: 'Eigen Stadion', note: undefined, period: undefined },
    ])
  })

  it('gives the periods of a list with a season and a day as a start, with its notes', () => {
    expect(
      stadiumViewsOf(
        [
          own('AFAS Stadion'),
          own('Cars Jeans Stadion', { note: 'Tijdelijk in Den Haag.', startDay: '2019-08-10' }),
          own('AFAS Stadion', { startSeason: '2020/21' }),
        ],
        visits,
      ),
    ).toEqual([
      { name: 'AFAS Stadion', note: undefined, period: 'tot 10 aug 2019' },
      { name: 'Cars Jeans Stadion', note: 'Tijdelijk in Den Haag.', period: '10 aug 2019 t/m 2019/20' },
      { name: 'AFAS Stadion', note: undefined, period: 'vanaf 2020/21' },
    ])
  })

  it('gives the list of its own for a club we never visited, and nothing for a club without either', () => {
    expect(stadiumViewsOf([own('Eigen Stadion')], [])).toEqual([
      { name: 'Eigen Stadion', note: undefined, period: undefined },
    ])
    expect(stadiumViewsOf([], [])).toEqual([])
  })
})

describe('upcomingOf', () => {
  // Between the played match of 24 October and the two that are still to come.
  const now = new Date('2026-10-30T13:40:00Z')
  const scheduled = (round: string, more: Partial<PublicClubMatch> = {}) =>
    match(null, null, {
      kickoffAt: new Date('2026-11-07T19:30:00Z'),
      matchDate: '2026-11-07',
      round,
      status: 'scheduled',
      ...more,
    })
  const rounds = (matches: readonly { round: string }[]) => matches.map((item) => item.round)

  it('gives the matches that have not begun, the next one first, whatever order the query gave', () => {
    const matches = [
      scheduled('Later', { kickoffAt: new Date('2027-02-14T15:30:00Z'), matchDate: '2027-02-14' }),
      scheduled('Eerst', { kickoffAt: new Date('2026-11-07T19:30:00Z') }),
      match(2, 0, { matchDate: '2026-10-24', round: 'Gespeeld' }),
    ]

    expect(rounds(upcomingOf(matches, 'all', now))).toEqual(['Eerst', 'Later'])
  })

  it('keeps a postponed match, and leaves out one that has begun without a result', () => {
    const matches = [
      scheduled('Uitgesteld', { matchDate: '2026-11-07', status: 'postponed' }),
      scheduled('Begonnen', { kickoffAt: new Date('2026-10-30T12:30:00Z'), matchDate: '2026-10-30' }),
      scheduled('Gepland', { kickoffAt: new Date('2026-12-05T19:30:00Z'), matchDate: '2026-12-05' }),
    ]

    expect(rounds(upcomingOf(matches.toReversed(), 'all', now)).toSorted()).toEqual(['Gepland', 'Uitgesteld'])
  })

  it('leaves out a cancelled match, whatever its day, as it is not played any more', () => {
    const matches = [
      scheduled('Geannuleerd', { matchDate: '2026-12-12', status: 'cancelled' }),
      scheduled('Oud', { kickoffAt: new Date('2020-03-14T17:30:00Z'), matchDate: '2020-03-14', status: 'cancelled' }),
      scheduled('Gepland', { kickoffAt: new Date('2026-12-05T19:30:00Z'), matchDate: '2026-12-05' }),
    ]

    expect(rounds(upcomingOf(matches, 'all', now))).toEqual(['Gepland'])
  })

  it('leaves out the cup with the choice league, and keeps it with all', () => {
    const matches = [scheduled('Beker', { competition: 'KNVB Beker' }), scheduled('Competitie')]

    expect(rounds(upcomingOf(matches, 'league', now))).toEqual(['Competitie'])
    expect(rounds(upcomingOf(matches, 'all', now)).toSorted()).toEqual(['Beker', 'Competitie'])
  })

  it('gives nothing for a club with only played matches, and does not change the list it is given', () => {
    const matches = [match(1, 0), match(0, 0)]
    const copy = [...matches]

    expect(upcomingOf(matches, 'all', now)).toEqual([])
    expect(matches).toEqual(copy)
  })

  it('agrees with Programma on what is to come and in which order, for the same matches', () => {
    // The query gives a season oldest first and a club newest first; the matches are the same.
    const season = [
      match(1, 0, { matchDate: '2026-10-24', round: 'Gespeeld', status: 'played' }),
      scheduled('Begonnen', { kickoffAt: new Date('2026-10-30T12:30:00Z'), matchDate: '2026-10-30' }),
      scheduled('Weekend', { dateText: 'weekend 12–14 februari', kickoffAt: null, matchDate: '2027-02-12' }),
      scheduled('Uitgesteld', { matchDate: '2026-11-21', status: 'postponed' }),
      scheduled('Avond', { kickoffAt: new Date('2026-11-07T19:30:00Z') }),
      scheduled('Middag', { kickoffAt: new Date('2026-11-07T14:30:00Z') }),
    ].toSorted(
      (a, b) =>
        a.matchDate.localeCompare(b.matchDate) ||
        (a.kickoffAt?.getTime() ?? 0) - (b.kickoffAt?.getTime() ?? 0) ||
        a.id - b.id,
    )
    const seasonMatches = season.map((item) => ({
      referee: null,
      refereeCountry: null,
      refereeFamilyName: null,
      refereeGivenName: null,
      ...item,
    })) satisfies PublicMatch[]

    expect(rounds(upcomingOf(season.toReversed(), 'all', now))).toEqual(
      rounds(overviewOf(seasonMatches, now).programme),
    )
    expect(rounds(upcomingOf(season.toReversed(), 'all', now))).toEqual(['Middag', 'Avond', 'Uitgesteld', 'Weekend'])
  })
})

describe('topPointsOf', () => {
  /** A record with the results given, the goals do not matter for the average. */
  const record = (name: string, won: number, drawn: number, lost: number): PublicClubRecord => ({
    country: null,
    drawn,
    firstPlayedSeason: '2024/25',
    goalsAgainst: 0,
    goalsFor: 0,
    id: name.length,
    lost,
    name,
    played: won + drawn + lost,
    slug: name.toLowerCase().replaceAll(' ', '-'),
    unknown: 0,
    won,
  })

  /** The clubs given and nine clubs without a point, which come after them. */
  const withFiller = (clubs: PublicClubRecord[]) => [
    ...clubs,
    ...Array.from({ length: 9 }, (_, index) => record(`Zzz vul ${index}`, 0, 0, 5)),
  ]

  it('counts 3 points for a win and 1 for a draw, as the column Punten does', () => {
    expect(pointsOf(record('A', 2, 1, 3))).toBe(7)
  })

  it('divides the points by the played matches and puts the highest average first', () => {
    const { places } = topPointsOf(
      withFiller([record('Laag', 1, 1, 3), record('Hoog', 4, 1, 0), record('Midden', 2, 2, 1)]),
      'all',
    )

    expect(places.slice(0, 3).map(({ name, place, played, points }) => [place, name, points, played])).toEqual([
      [1, 'Hoog', 13, 5],
      [2, 'Midden', 8, 5],
      [3, 'Laag', 4, 5],
    ])
  })

  it('leaves out a club with fewer than five played matches, whatever its average', () => {
    const { places, played } = topPointsOf(
      withFiller([record('Eén keer', 1, 0, 0), record('Vier keer', 4, 0, 0), record('Vijf', 0, 0, 5)]),
      'all',
    )

    expect(places.map(({ name }) => name)).toContain('Vijf')
    expect(places.map(({ name }) => name)).not.toContain('Eén keer')
    expect(places.map(({ name }) => name)).not.toContain('Vier keer')
    // Vijf and the nine other clubs without a point, five matches each.
    expect(played).toBe(50)
  })

  it('counts the matches of every club that counts, up to 5 places', () => {
    const records = Array.from({ length: 12 }, (_, index) =>
      record(`Club ${String(index).padStart(2, '0')}`, 5 - (index % 5), 0, index % 5),
    )
    const { places, played } = topPointsOf(records, 'all')

    expect(places).toHaveLength(5)
    expect(played).toBe(60)

    const many = Array.from({ length: 30 }, (_, index) => record(`Club ${index}`, 5 - (index % 5), 0, index % 5))

    expect(topPointsOf(many, 'all').places).toHaveLength(5)
    expect(topPointsOf(many, 'all').places.at(-1)?.place).toBe(5)
  })

  it('orders on the real ratio and not on the rounded average', () => {
    // 19 out of 8 (2,375) and 31 out of 13 (2,3846) both show as 2,38; the second is higher.
    const { places } = topPointsOf(withFiller([record('Acht', 6, 1, 1), record('Dertien', 10, 1, 2)]), 'all')

    expect(places.slice(0, 2).map(({ name }) => name)).toEqual(['Dertien', 'Acht'])
  })

  it('gives clubs with the same average each a place of their own, from 1', () => {
    const { places } = topPointsOf(withFiller([record('B', 2, 1, 2), record('A', 2, 1, 2)]), 'all')

    expect(places.slice(0, 2).map(({ name, place }) => [place, name])).toEqual([
      [1, 'A'],
      [2, 'B'],
    ])
  })

  it('has a place for each club that counts when there are fewer than five', () => {
    const two = [record('Een', 5, 0, 0), record('Twee', 0, 0, 5), record('Vier', 4, 0, 0)]

    expect(topPointsOf(two, 'all').places.map(({ name }) => name)).toEqual(['Een', 'Twee'])
    expect(topPointsOf(two, 'all').played).toBe(10)
  })

  it('has no places, and no matches, when no club has five played matches', () => {
    const none = { clubs: 0, includesTwoPointSeasons: false, places: [], played: 0 }

    expect(topPointsOf([record('Vier', 4, 0, 0)], 'all')).toEqual(none)
    expect(topPointsOf([], 'all')).toEqual(none)
  })

  it('counts three for a win in every season, and knows when a club that counts goes back before 1995/96', () => {
    const since = (name: string, played: number, firstPlayedSeason: string) => ({
      ...record(name, played, 0, 0),
      firstPlayedSeason,
    })

    for (const rank of [topPointsOf, hardestOf]) {
      expect(rank([since('Oud', 5, '1994/95')], 'all')).toMatchObject({
        includesTwoPointSeasons: true,
        places: [{ name: 'Oud', points: 15 }],
      })
      // A club with too few matches is not counted, so its old season is not either.
      expect(rank([since('Nieuw', 5, '1995/96'), since('Oud', 4, '1990/91')], 'all').includesTwoPointSeasons).toBe(
        false,
      )
    }
  })
})

describe('hardestOf', () => {
  const record = (name: string, won: number, drawn: number, lost: number): PublicClubRecord => ({
    country: null,
    drawn,
    firstPlayedSeason: '2024/25',
    goalsAgainst: 0,
    goalsFor: 0,
    id: name.length,
    lost,
    name,
    played: won + drawn + lost,
    slug: name.toLowerCase().replaceAll(' ', '-'),
    unknown: 0,
    won,
  })
  const many = [
    ...Array.from({ length: 9 }, (_, index) => record(`Hoog ${index}`, 4, 1, 0)),
    record('Laagste', 0, 0, 5),
    record('Tweede', 1, 0, 4),
  ]

  it('gives the clubs with the fewest points per match, the lowest first, from place 1', () => {
    const { places } = hardestOf(
      [...many, record('Derde', 1, 1, 3), record('Vierde', 1, 2, 2), record('Vijfde', 2, 0, 3)],
      'all',
    )

    expect(places.slice(0, 5).map(({ name, place, points }) => [place, name, points])).toEqual([
      [1, 'Laagste', 0],
      [2, 'Tweede', 3],
      [3, 'Derde', 4],
      [4, 'Vierde', 5],
      [5, 'Vijfde', 6],
    ])
    expect(places).toHaveLength(5)
  })

  it('orders on the real ratio and not on the rounded average', () => {
    // 19 out of 8 (2,375) and 31 out of 13 (2,3846) both show as 2,38; the first is lower.
    const { places } = hardestOf(
      [
        ...Array.from({ length: 8 }, (_, index) => record(`Hoog ${index}`, 4, 1, 0)),
        record('Dertien', 10, 1, 2),
        record('Acht', 6, 1, 1),
      ],
      'all',
    )

    expect(places.slice(0, 2).map(({ name }) => name)).toEqual(['Acht', 'Dertien'])
  })

  it('leaves out a club with fewer than five played matches', () => {
    const { places } = hardestOf([...many, record('Vier keer', 0, 0, 4)], 'all')

    expect(places.map(({ name }) => name)).not.toContain('Vier keer')
  })

  it('counts the matches of every club that counts', () => {
    expect(hardestOf(many, 'all').played).toBe(55)
  })

  it('has at most five places, and one for each club that counts when there are fewer', () => {
    expect(hardestOf(many, 'all').places).toHaveLength(5)
    expect(hardestOf([...many.slice(0, 2), record('Vier', 0, 0, 4)], 'all').places).toHaveLength(2)
    expect(hardestOf([record('Vier', 0, 0, 4)], 'all')).toMatchObject({ clubs: 0, places: [], played: 0 })
  })

  it('has no places when there is no club', () => {
    expect(hardestOf([], 'all')).toEqual({ clubs: 0, includesTwoPointSeasons: false, places: [], played: 0 })
  })

  it('shares no club with the top 5 when there are ten clubs and no two are level', () => {
    // Five matches each, with 0 to 8 and 10 points: no two clubs are level.
    const clubs = [0, 1, 2, 3, 4, 5, 6, 7, 8, 10].map((points) =>
      record(
        `Club ${String(points).padStart(2, '0')}`,
        Math.floor(points / 3),
        points % 3,
        5 - Math.floor(points / 3) - (points % 3),
      ),
    )
    const top = topPointsOf(clubs, 'all').places.map(({ slug }) => slug)
    const hardest = hardestOf(clubs, 'all').places.map(({ slug }) => slug)

    expect(hardest).toHaveLength(5)
    expect(hardest.filter((slug) => top.includes(slug))).toEqual([])
  })
})

describe.each([
  ['all', 5],
  ['league', 5],
  ['playoffs', 2],
  ['cup', 3],
  ['europe', 2],
] as const)('the minimum of the ranking cards with the choice %s', (choice, minimum) => {
  /** A club we beat every time. */
  const record = (name: string, played: number): PublicClubRecord => ({
    country: null,
    drawn: 0,
    firstPlayedSeason: '2024/25',
    goalsAgainst: 0,
    goalsFor: 0,
    id: name.length,
    lost: 0,
    name,
    played,
    slug: name.toLowerCase().replaceAll(' ', '-'),
    unknown: 0,
    won: played,
  })
  const records = [record('Genoeg', minimum), record('Te weinig', minimum - 1)]

  it(`counts a club from ${minimum} played matches for Het makkelijkst and Het moeilijkst`, () => {
    for (const rank of [topPointsOf, hardestOf]) {
      const { places, played } = rank(records, choice)

      expect(places.map(({ name }) => name)).toEqual(['Genoeg'])
      expect(played).toBe(minimum)
    }
  })
})

/**
 * The order of the two cards, step by step. Each pair of clubs is level on every step before
 * the one it tests, and every step after it says the opposite, so a step that goes or moves
 * fails.
 */
describe('the order of Het makkelijkst and Het moeilijkst', () => {
  const record = (name: string, results: [number, number, number], goals: [number, number] = [0, 0]) => {
    const [won, drawn, lost] = results

    return {
      country: null,
      drawn,
      firstPlayedSeason: '2024/25',
      goalsAgainst: goals[1],
      goalsFor: goals[0],
      id: name.length,
      lost,
      name,
      played: won + drawn + lost,
      slug: name.toLowerCase(),
      unknown: 0,
      won,
    } satisfies PublicClubRecord
  }
  const namesOf = (rank: typeof topPointsOf, records: PublicClubRecord[]) =>
    rank(records, 'cup').places.map(({ name }) => name)

  it.each([
    [
      'the points per match',
      record('Zeta', [7, 0, 1], [8, 8]),
      // 7 points from 3 matches is a lower average, with fewer points lost.
      record('Alfa', [2, 1, 0], [20, 0]),
    ],
    ['the fewest points lost', record('Zeta', [2, 0, 1], [3, 3]), record('Alfa', [4, 0, 2], [20, 2])],
    ['the best goal difference', record('Zeta', [2, 0, 1], [5, 1]), record('Alfa', [2, 0, 1], [20, 17])],
    ['the most goals for', record('Zeta', [2, 0, 1], [6, 3]), record('Alfa', [2, 0, 1], [4, 1])],
  ])('goes by %s, and the other way round on Het moeilijkst', (_step, stronger, weaker) => {
    for (const records of [
      [stronger, weaker],
      [weaker, stronger],
    ]) {
      expect(namesOf(topPointsOf, records)).toEqual([stronger.name, weaker.name])
      expect(namesOf(hardestOf, records)).toEqual([weaker.name, stronger.name])
    }
  })

  it('goes by the name from A to Z on both cards when nothing else tells two clubs apart', () => {
    const records = [record('Zeta', [2, 0, 1], [4, 1]), record('Alfa', [2, 0, 1], [4, 1])]

    expect(namesOf(topPointsOf, records)).toEqual(['Alfa', 'Zeta'])
    expect(namesOf(hardestOf, records)).toEqual(['Alfa', 'Zeta'])
  })

  it('takes 0 points from 6 matches as harder than 0 points from 3', () => {
    const records = [record('Zes', [0, 0, 6], [5, 6]), record('Drie', [0, 0, 3], [0, 9])]

    expect(namesOf(hardestOf, records)).toEqual(['Zes', 'Drie'])
    expect(namesOf(topPointsOf, records)).toEqual(['Drie', 'Zes'])
  })

  it('counts every club with enough matches, also those without a place', () => {
    const records = [
      ...Array.from({ length: 7 }, (_, index) => record(`Club ${index}`, [3, 0, 0])),
      record('Te weinig', [2, 0, 0]),
    ]

    expect(topPointsOf(records, 'cup').clubs).toBe(7)
    expect(hardestOf(records, 'cup').clubs).toBe(7)
    expect(topPointsOf(records, 'cup').places).toHaveLength(5)
  })
})

describe('timelineOf', () => {
  // The afternoon of 30 October 2026: the season 2026/27, the 37th since 1990/91.
  const now = new Date('2026-10-30T13:40:00Z')
  const played = (season: string, matchDate: string, ours: number, theirs: number, more = {}) =>
    match(ours, theirs, { matchDate, season, ...more })

  it('has two places for each season from 1990/91 up to and including the season of now', () => {
    expect(timelineOf([], now, 1990)).toHaveLength(74)
    expect(timelineOf([], new Date('2000-10-30T12:00:00Z'), 1990)).toHaveLength(22)
    expect(timelineOf([], new Date('1990-07-01T00:00:00Z'), 1990)).toHaveLength(2)
  })

  it('starts with the season of the first year it is given, the first season we have matches of', () => {
    const matches = [played('2025/26', '2026-02-01', 1, 0), played('2009/10', '2010-03-07', 1, 0)]
    const places = timelineOf(matches, now, 2010)

    expect(places).toHaveLength(34)
    expect(places.slice(30, 34)).toEqual(['W', null, null, null])
    expect(places.filter((place) => place !== null)).toEqual(['W'])
    expect(timelineOf([played('2010/11', '2011-02-12', 0, 2)], now, 2010).slice(0, 2)).toEqual(['V', null])
  })

  it('has only empty places without matches', () => {
    expect(timelineOf([], now, 1990).every((place) => place === null)).toBe(true)
  })

  it('puts the first match of a season on the left and the second on the right, by the day', () => {
    // The matches are given newest first, as the query has them.
    const places = timelineOf([played('2025/26', '2026-02-01', 0, 1), played('2025/26', '2025-09-13', 3, 0)], now, 1990)

    expect(places.slice(70, 74)).toEqual(['W', 'V', null, null])
  })

  it('fills only the first place of a season with one match', () => {
    expect(timelineOf([played('2024/25', '2025-03-01', 1, 1)], now, 1990).slice(68, 72)).toEqual([
      'G',
      null,
      null,
      null,
    ])
  })

  it('leaves a season without a match empty, so a club that played lower leaves a gap', () => {
    const places = timelineOf([played('2012/13', '2013-03-02', 2, 0), played('2010/11', '2011-02-12', 0, 2)], now, 1990)

    expect(places.slice(40, 46)).toEqual(['V', null, null, null, 'W', null])
  })

  it('leaves out a cup match, a play-off match and a match that was not played', () => {
    const places = timelineOf(
      [
        played('2025/26', '2026-03-01', 2, 0, { competition: 'KNVB Beker' }),
        played('2025/26', '2026-05-24', 2, 0, { competition: 'Play-offs' }),
        played('2025/26', '2026-04-01', 2, 0, { goalsAgainst: null, goalsFor: null, status: 'scheduled' }),
        played('2025/26', '2025-10-04', 0, 0),
      ],
      now,
      1990,
    )

    expect(places.slice(70, 72)).toEqual(['G', null])
  })

  it('shows the first match of the current season when only the match at home has been played', () => {
    const places = timelineOf(
      [
        played('2026/27', '2026-10-24', 2, 0),
        played('2026/27', '2027-03-01', 0, 0, { goalsAgainst: null, goalsFor: null, status: 'scheduled' }),
      ],
      now,
      1990,
    )

    expect(places.slice(72)).toEqual(['W', null])
  })

  it('leaves out a third match of a season, because the chart has two places for it', () => {
    const places = timelineOf(
      [
        played('2025/26', '2026-05-01', 0, 5),
        played('2025/26', '2026-02-01', 1, 0),
        played('2025/26', '2025-09-13', 1, 1),
      ],
      now,
      1990,
    )

    expect(places.slice(70, 72)).toEqual(['G', 'W'])
  })

  it('leaves out a match from before 1990/91 and a match past the season of now', () => {
    const places = timelineOf(
      [
        played('2027/28', '2027-09-01', 1, 0),
        played('1990/91', '1991-02-02', 1, 0),
        played('1989/90', '1990-02-02', 1, 0),
      ],
      now,
      1990,
    )

    expect(places.filter((place) => place !== null)).toEqual(['W'])
    expect(places[1]).toBeNull()
    expect(places[0]).toBe('W')
  })

  it('starts a new season on 1 July', () => {
    const matches = [played('2025/26', '2026-02-01', 1, 0), played('2026/27', '2026-08-15', 0, 1)]

    // Until the end of 30 June 2026 the last season is 2025/26 and the axis ends there.
    expect(timelineOf(matches, new Date('2026-06-30T21:59:59Z'), 1990)).toHaveLength(72)
    expect(timelineOf(matches, new Date('2026-06-30T21:59:59Z'), 1990).slice(70)).toEqual(['W', null])
    // From 1 July the axis has the season 2026/27, with its two empty places.
    expect(timelineOf(matches, new Date('2026-07-01T00:00:00Z'), 1990)).toHaveLength(74)
    expect(timelineOf(matches, new Date('2026-07-01T00:00:00Z'), 1990).slice(70)).toEqual(['W', null, 'V', null])
  })

  it('does not depend on the order the matches are given in', () => {
    const matches = [played('2025/26', '2025-09-13', 3, 0), played('2025/26', '2026-02-01', 0, 1)]

    expect(timelineOf(matches, now, 1990)).toEqual(timelineOf([...matches].reverse(), now, 1990))
  })
})

describe('hasTimeline', () => {
  it('needs four matches played in the Eredivisie, and the cup does not count', () => {
    const league = (count: number) => Array.from({ length: count }, () => match(1, 0))

    expect(hasTimeline(league(3))).toBe(false)
    expect(hasTimeline(league(4))).toBe(true)
    expect(hasTimeline([...league(3), match(1, 0, { competition: 'KNVB Beker' })])).toBe(false)
    expect(hasTimeline([...league(3), match(null, null, { status: 'scheduled' })])).toBe(false)
  })
})

describe('clubPlacesOf', () => {
  const ours = (season: string, position: number | undefined, now = false): FinalPlace => ({
    now,
    row:
      position === undefined
        ? undefined
        : { competition: 'Eredivisie', goalDifference: 0, played: 34, points: 0, pointsDeducted: 0, position },
    season,
  })
  const places = [
    ours('2022/23', 4),
    ours('2023/24', 6),
    ours('2024/25', undefined),
    ours('2025/26', 8),
    ours('2026/27', 2, true),
  ]
  const table = (
    season: string,
    club: string,
    position: number,
    competition: 'Eerste divisie' | 'Eredivisie' = 'Eredivisie',
  ) => ({
    club,
    competition,
    position,
    season,
  })

  const club = (names: readonly NamePeriodLine[], otherNames: string[], opponents: string[]) => ({
    club: { id: 1, name: 'FC Zwolle', otherNames, slug: 'fc-zwolle', wikipediaPage: null },
    matches: opponents.map((opponent) => ({ ...matches[0]!, opponent })),
    names: [...names],
  })

  it('gives both places of every season in which both are in the table, the newest first', () => {
    const rows = [
      table('2022/23', 'FC Zwolle', 11),
      table('2023/24', 'FC Zwolle', 9),
      table('2025/26', 'FC Zwolle', 16),
    ]

    expect(clubPlacesOf(places, rows, clubKeysOf(club([], [], [])))).toEqual([
      { competition: 'Eredivisie', ours: 8, season: '2025/26', theirs: 16 },
      { competition: 'Eredivisie', ours: 6, season: '2023/24', theirs: 9 },
      { competition: 'Eredivisie', ours: 4, season: '2022/23', theirs: 11 },
    ])
  })

  it('gives the league of a season that was not in the Eredivisie', () => {
    const eerste: FinalPlace[] = [
      {
        now: false,
        row: {
          competition: 'Eerste divisie',
          goalDifference: 0,
          played: 38,
          points: 0,
          pointsDeducted: 0,
          position: 3,
        },
        season: '1991/92',
      },
    ]
    const rows = [table('1991/92', 'FC Zwolle', 9, 'Eerste divisie')]

    expect(clubPlacesOf(eerste, rows, clubKeysOf(club([], [], [])))).toEqual([
      { competition: 'Eerste divisie', ours: 3, season: '1991/92', theirs: 9 },
    ])
  })

  it('leaves out a season in which the club is not in the table', () => {
    const rows = [table('2022/23', 'FC Zwolle', 11), table('2023/24', 'Ajax', 1), table('2025/26', 'FC Zwolle', 16)]

    expect(clubPlacesOf(places, rows, clubKeysOf(club([], [], []))).map((place) => place.season)).toEqual([
      '2025/26',
      '2022/23',
    ])
  })

  it('leaves out a season in which we are not in the table, and the season that is going on', () => {
    const rows = [table('2024/25', 'FC Zwolle', 3), table('2026/27', 'FC Zwolle', 1)]

    expect(clubPlacesOf(places, rows, clubKeysOf(club([], [], [])))).toEqual([])
  })

  it('finds a club that changed its name under every name it had', () => {
    // PEC Zwolle was FC Zwolle until 2012/13 and wrote N.E.C.-style dots in some seasons.
    const rows = [
      table('2022/23', 'FC Zwolle', 11),
      table('2023/24', 'P.E.C. Zwolle', 9),
      table('2025/26', 'PEC Zwolle', 16),
    ]
    const renamed = club(
      [
        { name: 'FC Zwolle', note: null, startDay: null, startSeason: null },
        { name: 'PEC Zwolle', note: null, startDay: null, startSeason: '2023/24' },
      ],
      [],
      [],
    )

    expect(clubPlacesOf(places, rows, clubKeysOf(renamed)).map((place) => [place.season, place.theirs])).toEqual([
      ['2025/26', 16],
      ['2023/24', 9],
      ['2022/23', 11],
    ])
  })

  it('finds the places of a club when the table shows a name of its list and no other spelling has it', () => {
    // The stand shows the name the club had that season, as its list says, whatever Wikipedia
    // wrote there.
    const rows = [table('2022/23', 'PEC Zwolle', 11), table('2025/26', 'FC Zwolle', 16)]
    const keys = clubKeysOf(
      club(
        [
          { name: 'FC Zwolle', note: null, startDay: null, startSeason: null },
          { name: 'PEC Zwolle', note: null, startDay: null, startSeason: '2012/13' },
        ],
        [],
        [],
      ),
    )

    expect(clubPlacesOf(places, rows, keys).map((place) => place.theirs)).toEqual([16, 11])
  })

  it('also knows a club by its other names and by the name of its matches', () => {
    const rows = [table('2022/23', 'Zwolle', 11), table('2025/26', 'Zwolse Boys', 16)]
    const keys = clubKeysOf(club([], ['Zwolle'], ['Zwolse Boys']))

    expect(clubPlacesOf(places, rows, keys).map((place) => place.theirs)).toEqual([16, 11])
  })

  it('does not take another club for this one', () => {
    const rows = [table('2022/23', 'FC Zwolle II', 11), table('2025/26', 'Sparta', 5)]

    expect(clubPlacesOf(places, rows, clubKeysOf(club([], [], [])))).toEqual([])
  })
})

describe('clubNamesOf', () => {
  it('has the name now, the other spellings, the names of its own list and of its matches, each once as written', () => {
    const page = {
      club: { id: 1, name: 'AZ Alkmaar', otherNames: ['AZ', 'Alkmaar'], slug: 'az-alkmaar', wikipediaPage: null },
      matches: [{ opponent: 'AZ' }, { opponent: 'Alkmaar' }, { opponent: 'AZ Alkmaar' }] as PublicClubMatch[],
      names: [{ name: 'AZ 67' }] as NamePeriodLine[],
    }

    expect(clubNamesOf(page)).toEqual(['AZ Alkmaar', 'AZ', 'Alkmaar', 'AZ 67'])
  })
})

describe('clubAttendanceOf', () => {
  const at = (attendance: null | number, day: string, more: Partial<PublicClubMatch> = {}) =>
    match(1, 0, { attendance, matchDate: day, season: seasonOf(new Date(`${day}T12:00:00Z`)), ...more })

  it('counts only the played matches at home, the oldest first', () => {
    const { average, known, slots } = clubAttendanceOf(
      [
        at(20000, '2026-10-24'),
        at(18000, '2025-10-24', { home: false }),
        at(16000, '2024-10-24'),
        at(30000, '2027-02-01', { goalsAgainst: null, goalsFor: null, status: 'scheduled' }),
      ],
      'all',
    )

    expect(slots.map((slot) => slot.attendance)).toEqual([16000, 20000])
    expect(known).toBe(2)
    expect(average).toBe(18000)
  })

  it('has an empty place for an unknown number and a stub for none, and counts neither in the average', () => {
    const { average, highest, known, slots } = clubAttendanceOf(
      [at(null, '2026-10-24'), at(0, '2025-10-24'), at(22000, '2024-10-24')],
      'all',
    )

    expect(slots.map((slot) => slot.attendance)).toEqual([22000, 0, null])
    expect(known).toBe(1)
    expect(average).toBe(22000)
    expect(highest?.attendance).toBe(22000)
  })

  it('has the largest number with the season it was in, the first one when two are equal', () => {
    const { highest } = clubAttendanceOf(
      [at(25000, '2026-10-24'), at(25000, '2024-10-24'), at(20000, '2025-10-24')],
      'all',
    )

    expect(highest?.match.season).toBe('2024/25')
  })

  it('has one place and one number for a club with a single home match', () => {
    const { average, highest, known, slots } = clubAttendanceOf([at(19000, '2026-10-24')], 'all')

    expect(slots).toHaveLength(1)
    expect([average, highest?.attendance, known]).toEqual([19000, 19000, 1])
  })

  it('follows the choice: the cup is not in the Eredivisie', () => {
    const matches = [at(20000, '2026-10-24'), at(12000, '2025-10-24', { competition: 'KNVB Beker' })]

    expect(clubAttendanceOf(matches, 'all').known).toBe(2)
    expect(clubAttendanceOf(matches, 'league').slots.map((slot) => slot.attendance)).toEqual([20000])
  })

  it('has no known number for a club without a number at a home match', () => {
    expect(clubAttendanceOf([at(null, '2026-10-24'), at(15000, '2025-10-24', { home: false })], 'all').known).toBe(0)
    expect(clubAttendanceOf([], 'all').known).toBe(0)
  })

  it('names the first season and then every fifth, at the middle of its matches', () => {
    const matches = Array.from({ length: 7 }, (_, index) => {
      const year = 2020 + index

      return [at(20000, `${year}-09-10`), at(21000, `${year}-12-10`)]
    })
      .flat()
      .toReversed()
    const { labels } = clubAttendanceOf(matches, 'all')

    expect(labels).toEqual([
      { at: 1, optional: true, text: '2020' },
      { at: 11, optional: true, text: '2025' },
    ])
  })
})

describe('lastWinsOf', () => {
  const table = [
    { club: 'sc Heerenveen', season: '2026/27' },
    { club: 'Ajax', season: '2026/27' },
    { club: 'FC Twente', season: '2026/27' },
    { club: 'N.E.C.', season: '2026/27' },
    { club: 'Oude Club', season: '2025/26' },
  ]
  const club = (name: string, lastWin: null | string, otherNames: string[] = []) => ({
    lastWin,
    name,
    otherNames,
    slug: name.toLowerCase().replaceAll(' ', '-'),
  })
  const clubs = [
    club('Ajax', '2024-03-02'),
    club('FC Twente', '2019-04-21'),
    club('NEC', '2024-03-02', ['N.E.C.']),
    club('Oude Club', '2010-01-01'),
  ]

  it('puts the longest wait first and counts the calendar days to today', () => {
    expect(lastWinsOf(table, clubs, '2026-11-12')).toEqual([
      { days: 2762, lastWin: '2019-04-21', name: 'FC Twente', slug: 'fc-twente' },
      { days: 985, lastWin: '2024-03-02', name: 'Ajax', slug: 'ajax' },
      { days: 985, lastWin: '2024-03-02', name: 'NEC', slug: 'nec' },
    ])
  })

  it('leaves out sc Heerenveen and the clubs of other seasons, and finds a club under another spelling', () => {
    expect(lastWinsOf(table, clubs, '2026-11-12')?.map((place) => place.name)).toEqual(['FC Twente', 'Ajax', 'NEC'])
  })

  it('orders the same day by name, with the Dutch collation', () => {
    const same = [club('Éerste Club', '2020-01-01'), club('Zesde Club', '2020-01-01'), club('Derde Club', '2020-01-01')]
    const rows = same.map((one) => ({ club: one.name, season: '2026/27' }))

    expect(lastWinsOf(rows, same, '2026-11-12')?.map((place) => place.name)).toEqual([
      'Derde Club',
      'Éerste Club',
      'Zesde Club',
    ])
  })

  it('puts a club we never beat last, with no day and no days, also when we never met it', () => {
    const never = [club('Ajax', '2024-03-02'), club('FC Twente', null), club('Nooit Gewonnen', null)]
    const rows = ['Ajax', 'FC Twente', 'Nooit Gewonnen'].map((name) => ({ club: name, season: '2026/27' }))

    expect(lastWinsOf(rows, never, '2026-11-12')).toEqual([
      { days: 985, lastWin: '2024-03-02', name: 'Ajax', slug: 'ajax' },
      { days: null, lastWin: null, name: 'FC Twente', slug: 'fc-twente' },
      { days: null, lastWin: null, name: 'Nooit Gewonnen', slug: 'nooit-gewonnen' },
    ])
  })

  it('counts a win of today as 0 days', () => {
    const rows = [
      { club: 'Ajax', season: '2026/27' },
      { club: 'FC Twente', season: '2026/27' },
    ]

    expect(lastWinsOf(rows, [club('Ajax', '2026-11-12'), club('FC Twente', '2026-11-11')], '2026-11-12')).toMatchObject(
      [
        { days: 1, name: 'FC Twente' },
        { days: 0, name: 'Ajax' },
      ],
    )
  })

  it('has no card with fewer than two clubs besides sc Heerenveen, or without a table', () => {
    expect(
      lastWinsOf(
        [
          { club: 'sc Heerenveen', season: '2026/27' },
          { club: 'Ajax', season: '2026/27' },
        ],
        clubs,
        '2026-11-12',
      ),
    ).toBeUndefined()
    expect(lastWinsOf([], clubs, '2026-11-12')).toBeUndefined()
  })

  it('keeps a club of the table that has no page, last and without a slug', () => {
    const rows = [
      { club: 'Ajax', season: '2026/27' },
      { club: 'FC Twente', season: '2026/27' },
      { club: 'Onbekend', season: '2026/27' },
    ]

    expect(lastWinsOf(rows, clubs, '2026-11-12')).toEqual([
      { days: 2762, lastWin: '2019-04-21', name: 'FC Twente', slug: 'fc-twente' },
      { days: 985, lastWin: '2024-03-02', name: 'Ajax', slug: 'ajax' },
      { days: null, lastWin: null, name: 'Onbekend', slug: null },
    ])
  })
})

describe('lastWinsOf for Thuis and Uit', () => {
  const rows = ['Ajax', 'FC Twente', 'Nooit Thuis'].map((club) => ({ club, season: '2026/27' }))
  const club = (name: string, lastWinHome: null | string, lastWinAway: null | string) => ({
    lastWin:
      [lastWinHome, lastWinAway]
        .filter((day) => day !== null)
        .toSorted()
        .at(-1) ?? null,
    lastWinAway,
    lastWinHome,
    name,
    otherNames: [],
    slug: name.toLowerCase().replaceAll(' ', '-'),
  })
  const clubs = [
    club('Ajax', '2024-03-02', '2020-01-01'),
    club('FC Twente', '2019-04-21', '2025-05-05'),
    club('Nooit Thuis', null, '2023-02-02'),
  ]

  it('counts only the last win at home for Thuis, longest wait first, a club never beaten there last', () => {
    expect(lastWinsOf(rows, clubs, '2026-11-12', 'home')).toEqual([
      { days: 2762, lastWin: '2019-04-21', name: 'FC Twente', slug: 'fc-twente' },
      { days: 985, lastWin: '2024-03-02', name: 'Ajax', slug: 'ajax' },
      { days: null, lastWin: null, name: 'Nooit Thuis', slug: 'nooit-thuis' },
    ])
  })

  it('counts only the last win away for Uit, with its own order', () => {
    expect(lastWinsOf(rows, clubs, '2026-11-12', 'away')?.map((place) => [place.name, place.lastWin])).toEqual([
      ['Ajax', '2020-01-01'],
      ['Nooit Thuis', '2023-02-02'],
      ['FC Twente', '2025-05-05'],
    ])
  })

  it('shows the later of the two for Alle, and has no card without enough clubs in any choice', () => {
    expect(lastWinsOf(rows, clubs, '2026-11-12')?.map((place) => place.lastWin)).toEqual([
      '2023-02-02',
      '2024-03-02',
      '2025-05-05',
    ])
    expect(lastWinsOf(rows.slice(0, 1), clubs, '2026-11-12', 'home')).toBeUndefined()
  })
})

describe('daysBetween', () => {
  it('counts calendar days, also over a change of the clock', () => {
    expect(daysBetween('2026-03-28', '2026-03-30')).toBe(2)
    expect(daysBetween('2026-10-24', '2026-10-26')).toBe(2)
    expect(daysBetween('2026-11-12', '2026-11-12')).toBe(0)
  })
})

describe('the choice Alle, Thuis or Uit on the page of a club', () => {
  it('reads ?waar= as thuis, uit or anything else, which is Alle', () => {
    expect(parseVenue('thuis')).toBe('home')
    expect(parseVenue('uit')).toBe('away')
    expect(parseVenue(undefined)).toBe('all')
    expect(parseVenue('Thuis')).toBe('all')
    expect(parseVenue('onzin')).toBe('all')
    expect(parseVenue(['thuis', 'uit'])).toBe('all')
  })

  it('keeps the matches at home, the matches away or all of them, in the order given', () => {
    const matches = [match(1, 0, { home: true }), match(0, 2, { home: false }), match(3, 3, { home: true })]

    expect(venueMatchesOf(matches, 'all')).toEqual(matches)
    expect(venueMatchesOf(matches, 'home').map(({ id: key }) => key)).toEqual([matches[0]!.id, matches[2]!.id])
    expect(venueMatchesOf(matches, 'away').map(({ id: key }) => key)).toEqual([matches[1]!.id])
  })

  it('leaves a match on neutral ground out of the choices home and away, and keeps it in all (#1855)', () => {
    const final = match(1, 0, { home: true, neutral: true })
    const matches = [match(1, 0, { home: true }), final, match(0, 2, { home: false })]

    expect(venueMatchesOf(matches, 'all')).toHaveLength(3)
    expect(venueMatchesOf(matches, 'home')).not.toContain(final)
    expect(venueMatchesOf(matches, 'away')).not.toContain(final)
    // A club met only on neutral ground has nothing to choose between.
    expect(hasBothVenues([final, match(0, 2, { home: false, neutral: true })])).toBe(false)
  })

  it('has a choice only when there is a match at home and one away, played or not', () => {
    const planned = match(null, null, { home: false, status: 'scheduled' })

    expect(hasBothVenues([match(1, 0, { home: true }), planned])).toBe(true)
    expect(hasBothVenues([match(1, 0, { home: true }), match(2, 2, { home: true })])).toBe(false)
    expect(hasBothVenues([planned])).toBe(false)
    expect(hasBothVenues([])).toBe(false)
  })

  it('writes the address of a choice with the competition, the venue and the page, in that order', () => {
    expect(clubQuery('all', 'all', 1)).toBe('')
    expect(clubQuery('all', 'home', 1)).toBe('waar=thuis')
    expect(clubQuery('league', 'away', 1)).toBe('competitie=eredivisie&waar=uit')
    expect(clubQuery('cup', 'home', 3)).toBe('competitie=beker&waar=thuis&pagina=3')
    expect(clubQuery('league', 'all', 2)).toBe('competitie=eredivisie&pagina=2')
  })
})

describe('the bar of a club we played a few times', () => {
  const links = (played: number) =>
    clubShortcutsOf({ hasStadium: false, matches: [], played, since: '2022/23', upcoming: 0 }).map((item) => item.href)

  it('links to Uitslagen geteld from four played matches', () => {
    expect(links(3)).toEqual(['#wedstrijden', '#onze-uitslagen'])
    expect(links(4)).toContain('#uitslagen-geteld')
  })
})
