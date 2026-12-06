import type { TestDatabase } from '@fansite/db/test-database'

import { withClubs } from '@fansite/db/clubs'
import {
  clubNamePeriods,
  clubs,
  leagueResults,
  matches,
  persons,
  players,
  standings,
  wikipediaPages,
} from '@fansite/db/schema'
import { madeUpLeagueResults, madeUpMatches, madeUpTable } from '@fansite/db/seed'
import { seedStaff } from '@fansite/db/staff-seed'
import { createTestDatabase } from '@fansite/db/test-database'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { CoachesCard } from './MatchViews'

// The matches page asks the database for one season at a time. This reads them the way the page
// does, from a real database with two seasons in it: the current one and an earlier one, made
// up, whose matches, table and Wikipedia pages differ, so a question about the wrong season
// shows.

vi.mock('./database', () => ({ getDatabase: () => database }))

let database: TestDatabase

// Friday 23 October 2026, in the season 2026/27.
const now = new Date('2026-10-23T13:40:00Z')
const earlier = new Date('2025-10-23T13:40:00Z')

beforeAll(async () => {
  database = await createTestDatabase()
})

afterAll(async () => {
  await database?.drop()
})

beforeEach(async () => {
  vi.resetModules()
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(now)
  await database.pool.query('DELETE FROM club_name_periods')
  await database.pool.query('DELETE FROM matches')
  await database.pool.query('DELETE FROM standings')
  await database.pool.query('DELETE FROM league_results')
  await database.pool.query('DELETE FROM wikipedia_pages')
  await database.pool.query('DELETE FROM staff')
  await seedStaff(database.db)
  await database.db.insert(matches).values(await withClubs(database.db, madeUpMatches(now)))
  await database.db.insert(matches).values(await withClubs(database.db, madeUpMatches(earlier).slice(0, 3)))
  await database.db.insert(standings).values(madeUpTable(now))
  await database.db.insert(standings).values(madeUpTable(earlier).slice(0, 4))
  await database.db.insert(leagueResults).values(madeUpLeagueResults(now))
  await database.db.insert(leagueResults).values(madeUpLeagueResults(earlier).slice(0, 2))
  await database.db.insert(wikipediaPages).values([
    { kind: 'standings', readAt: now, season: '2026/27', title: 'Eredivisie 2026/27' },
    { kind: 'standings', readAt: earlier, season: '2025/26', title: 'Eredivisie 2025/26' },
    { kind: 'cup', readAt: earlier, season: '2025/26', title: 'KNVB Beker 2025/26' },
  ])
})

afterEach(() => {
  vi.useRealTimers()
})

describe('getPlayedCompetitions', () => {
  it('gives each competition with a played match once, and none with only a match to come', async () => {
    const { getPlayedCompetitions } = await import('./matches')
    const [played] = madeUpMatches(earlier).filter(
      (match) => match.status === 'played' && match.competition === 'Eredivisie',
    )
    const match = (competition: 'Eerste divisie' | 'Europa League', status: 'played' | 'scheduled', day: string) => ({
      ...played!,
      competition,
      matchDate: day,
      round: day,
      season: '1991/92',
      status,
      ...(status === 'scheduled' ? { attendance: null, goalsAgainst: null, goalsFor: null } : {}),
    })

    await database.db.delete(matches)
    await database.db
      .insert(matches)
      .values(
        await withClubs(database.db, [
          played!,
          match('Eerste divisie', 'played', '1991-09-01'),
          match('Eerste divisie', 'played', '1991-09-08'),
          match('Europa League', 'scheduled', '1991-09-15'),
        ]),
      )

    expect((await getPlayedCompetitions()).toSorted()).toEqual(['Eerste divisie', played!.competition].toSorted())
  })
})

describe('getLeagueResults', () => {
  it('gives the results of the season it is asked for and of no other', async () => {
    const { getLeagueResults } = await import('./matches')

    expect(await getLeagueResults('2026/27')).toHaveLength(madeUpLeagueResults(now).length)
    expect(await getLeagueResults('2025/26')).toHaveLength(2)
    expect(await getLeagueResults('2010/11')).toEqual([])
  })

  it('keeps the current season for five minutes and an earlier season for an hour', async () => {
    const { getLeagueResults } = await import('./matches')
    const first = await getLeagueResults('2026/27')
    const firstEarlier = await getLeagueResults('2025/26')

    vi.setSystemTime(new Date(now.getTime() + 4 * 60 * 1000))
    expect(await getLeagueResults('2026/27')).toBe(first)
    expect(await getLeagueResults('2025/26')).toBe(firstEarlier)

    vi.setSystemTime(new Date(now.getTime() + 6 * 60 * 1000))
    expect(await getLeagueResults('2026/27')).not.toBe(first)
    expect(await getLeagueResults('2025/26')).toBe(firstEarlier)

    vi.setSystemTime(new Date(now.getTime() + 61 * 60 * 1000))
    expect(await getLeagueResults('2025/26')).not.toBe(firstEarlier)
  })
})

describe('the tables of a season with the name of the season of a club', () => {
  // Demo Boys has a list: FC Demo until 5 October 2026, a day in the middle of the current
  // season, and Demo Boys after it. The table of the earlier season is all FC Demo.
  async function nameDemoBoys() {
    const club = (await database.db.select({ id: clubs.id, name: clubs.name }).from(clubs)).find(
      (candidate) => candidate.name === 'Demo Boys',
    )

    await database.db.insert(clubNamePeriods).values([
      { clubId: club!.id, name: 'FC Demo', position: 0 },
      { clubId: club!.id, name: 'Demo Boys', position: 1, startDay: '2026-10-05' },
    ])
  }

  it('names the clubs of the table on the day the table holds for, and keeps the other clubs as written', async () => {
    await nameDemoBoys()

    const { getMatchData } = await import('./matches')
    const current = (await getMatchData('2026/27')).standings.map((row) => row.club)
    const earlierTable = (await getMatchData('2025/26')).standings.map((row) => row.club)

    expect(current).toContain('Demo Boys')
    expect(earlierTable).toContain('FC Demo')
    expect(earlierTable).not.toContain('Demo Boys')
    expect(earlierTable).toContain('Proefstad SV')
    expect(earlierTable).toContain('sc Heerenveen')
  })

  it('names the clubs of a result on the day it was played, also in the middle of a season', async () => {
    await nameDemoBoys()

    const { getLeagueResults } = await import('./matches')
    const results = await getLeagueResults('2026/27')
    const demo = results.filter((result) => [result.homeClub, result.awayClub].some((club) => /Demo/.test(club)))

    expect(demo.map((result) => [result.playedOn, result.homeClub])).toEqual([
      ['2026-10-02', 'FC Demo'],
      ['2026-10-09', 'Demo Boys'],
    ])
  })

  it('leaves the stored table and results as Wikipedia wrote them', async () => {
    await nameDemoBoys()

    const { getMatchData } = await import('./matches')

    await getMatchData('2025/26')

    const stored = await database.db.select({ club: standings.club }).from(standings)

    expect(stored.map((row) => row.club)).toContain('Demo Boys')
    expect(stored.map((row) => row.club)).not.toContain('FC Demo')
  })

  it('keeps the spelling of Wikipedia for every club when no club has a list', async () => {
    const { getMatchData } = await import('./matches')

    expect((await getMatchData('2025/26')).standings.map((row) => row.club)).toContain('Demo Boys')
  })
})

describe('getMatchData', () => {
  it('gives the current season when it is asked for no season, as the homepage does', async () => {
    const { getMatchData } = await import('./matches')
    const data = await getMatchData()

    expect(data.season).toBe('2026/27')
    expect(data.matches).toHaveLength(madeUpMatches(now).length)
    expect(data.standings).toHaveLength(madeUpTable(now).length)
    expect(data.pages.map((page) => page.title)).toEqual(['Eredivisie 2026/27'])
  })

  it('gives the matches, the table and the pages of the season it is asked for and of no other', async () => {
    const { getMatchData } = await import('./matches')
    const data = await getMatchData('2025/26')

    expect(data.season).toBe('2025/26')
    expect(data.matches).toHaveLength(3)
    expect(data.matches.every((match) => match.matchDate.startsWith('2025-'))).toBe(true)
    expect(data.standings).toHaveLength(4)
    expect(data.pages.map((page) => page.title).toSorted()).toEqual(['Eredivisie 2025/26', 'KNVB Beker 2025/26'])
  })

  it('gives nothing for a season without data, and does not take the current season for it', async () => {
    const { getMatchData } = await import('./matches')
    const data = await getMatchData('2010/11')

    expect(data).toMatchObject({ matches: [], pages: [], season: '2010/11', standings: [] })
  })

  it('gives the head coaches of the season it is asked for, in the order they began', async () => {
    const { getMatchData } = await import('./matches')

    expect((await getMatchData()).coaches.map((coach) => coach.name)).toEqual(['Robin Veldman'])
    expect((await getMatchData('2024/25')).coaches.map((coach) => [coach.name, coach.interim])).toEqual([
      ['Robin van Persie', false],
      ['Henk Brugge', true],
      ['Robin Veldman', false],
    ])
    // The end of Van Persie is the day of the announcement of the club, known to the day.
    expect((await getMatchData('2024/25')).coaches[0]).toMatchObject({ endDate: '2025-02-23', endPrecision: 'day' })
    expect((await getMatchData('2010/11')).coaches.map((coach) => coach.name)).toEqual(['Ron Jans'])
  })

  it('shows one head coach without a period on the card of 2011/12 and of 2012/13 (#1973)', async () => {
    const { getMatchData } = await import('./matches')
    // The items of the list, each as its text between the tags: `|Ron| |Jans|`.
    const itemsOf = async (season: string) =>
      [
        ...renderToStaticMarkup(createElement(CoachesCard, { coaches: (await getMatchData(season)).coaches })).matchAll(
          /<li[^>]*>(.*?)<\/li>/g,
        ),
      ].map(([, item]) => item!.replaceAll(/<[^>]*>/g, '|').replaceAll(/\|+/g, '|'))

    // Jans coached to the end of 2011/12, and Van Basten began in July 2012.
    expect(await itemsOf('2011/12')).toEqual(['|Ron| |Jans|'])
    expect(await itemsOf('2012/13')).toEqual(['|Marco| |van Basten|'])
  })

  it('keeps the current season for the homepage after a visit to an earlier season', async () => {
    const { getMatchData } = await import('./matches')

    await getMatchData('2025/26')

    expect((await getMatchData()).season).toBe('2026/27')
    expect((await getMatchData()).matches).toHaveLength(madeUpMatches(now).length)
  })

  it('keeps the current season for five minutes and an earlier season for an hour', async () => {
    const { getMatchData } = await import('./matches')
    const first = await getMatchData()
    const firstEarlier = await getMatchData('2025/26')

    vi.setSystemTime(new Date(now.getTime() + 4 * 60 * 1000))
    expect(await getMatchData()).toBe(first)
    expect(await getMatchData('2025/26')).toBe(firstEarlier)

    vi.setSystemTime(new Date(now.getTime() + 6 * 60 * 1000))
    expect(await getMatchData()).not.toBe(first)
    expect(await getMatchData('2025/26')).toBe(firstEarlier)

    vi.setSystemTime(new Date(now.getTime() + 61 * 60 * 1000))
    expect(await getMatchData('2025/26')).not.toBe(firstEarlier)
  })
})

describe('getMatchSeasons', () => {
  it('gives the seasons that have matches, the newest first', async () => {
    const { getMatchSeasons } = await import('./matches')

    expect(await getMatchSeasons()).toEqual(['2026/27', '2025/26'])
  })

  it('has the current season also before its first match is in the database', async () => {
    await database.pool.query("DELETE FROM matches WHERE season = '2026/27'")

    const { getMatchSeasons } = await import('./matches')

    expect(await getMatchSeasons()).toEqual(['2026/27', '2025/26'])
  })

  it('leaves a season after the current one out, because it has no page', async () => {
    await database.db
      .insert(matches)
      .values(await withClubs(database.db, madeUpMatches(new Date('2027-10-23T13:40:00Z')).slice(0, 1)))

    const { getMatchSeasons } = await import('./matches')

    expect(await getMatchSeasons()).toEqual(['2026/27', '2025/26'])
  })

  it('leaves a season out that has only a table or a page', async () => {
    await database.db.insert(standings).values(madeUpTable(new Date('2024-10-23T13:40:00Z')).slice(0, 1))

    const { getMatchSeasons } = await import('./matches')

    expect(await getMatchSeasons()).toEqual(['2026/27', '2025/26'])
  })
})

describe('getPersonSeasons and getPersonSeasonSources (#1954)', () => {
  afterEach(async () => {
    await database.pool.query('DELETE FROM players')
    await database.pool.query('DELETE FROM persons')
  })

  it('gives the cards the source of each row, and the years at the club each season once', async () => {
    const { getPersonSeasons, getPersonSeasonSources } = await import('./matches')
    const [{ insertId: personId }] = await database.db
      .insert(persons)
      .values({ familyName: 'Oud', givenName: 'Jan', name: 'Jan Oud' })

    await database.db.insert(players).values([
      { personId, searchTerm: 'Oud Jan', season: '2010/11', sourceName: 'Jan Oud' },
      { personId, searchTerm: 'Oud', season: '2010/11', source: 'verslag', sourceName: 'Oud' },
      { personId, searchTerm: 'Oud', season: '2011/12', source: 'verslag', sourceName: 'Oud' },
    ])

    expect(await getPersonSeasonSources()).toEqual([
      { personId, season: '2010/11', source: 'selectie' },
      { personId, season: '2010/11', source: 'verslag' },
      { personId, season: '2011/12', source: 'verslag' },
    ])
    // The years on Doelpunten and Meeste seizoenen count every season with a row, as before.
    expect(await getPersonSeasons()).toEqual(new Map([[personId, ['2010/11', '2011/12']]]))
  })
})
