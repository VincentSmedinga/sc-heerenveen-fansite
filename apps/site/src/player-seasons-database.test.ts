import type { TestDatabase } from '@fansite/db/test-database'

import { withClubs } from '@fansite/db/clubs'
import { readPlayerReportStats } from '@fansite/db/match-reports'
import {
  matchAppearances,
  matchCards,
  matches,
  matchGoals,
  matchReportedAssists,
  matchReports,
  matchSubstitutions,
  matchUnreportedCards,
  persons,
  players,
  playerSeasonStats,
  standings,
  statsApiReportSource,
} from '@fansite/db/schema'
import { seasonOf } from '@fansite/db/season'
import { createTestDatabase } from '@fansite/db/test-database'
import { fillLineUps } from '@fansite/db/test-line-ups'
import { readUnreportedCards } from '@fansite/db/unreported-cards'
import { eq } from 'drizzle-orm'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { assistSeasonsOf, cardSeasonsOf, listCount, playerListLinks } from './player-lists'
import {
  assistsKnownInSeason,
  playerCompetitionOptions,
  playerSeasonsOf,
  readEveryPlayerFacts,
  readPlayerSeasonFacts as readFacts,
} from './player-seasons'
import { playerSeasonsTable } from './PlayerSeasonsCard'
import { getSeasonReportFigures } from './season-report-figures'

let database: TestDatabase

vi.mock('./database', () => ({ getDatabase: () => ({ db: database.db }) }))

beforeAll(async () => {
  database = await createTestDatabase()
})

afterAll(async () => {
  await database?.drop()
})

/** The matches whose line-up of ours is left short of eleven. */
const short: number[] = []

/** What is read of a person, with the other made-up reports filled up to eleven starters. */
async function readPlayerSeasonFacts(personId: number) {
  await fillLineUps(database.db, short)

  return readFacts(personId)
}

beforeEach(async () => {
  short.length = 0
  await database.pool.query('DELETE FROM matches')
  await database.pool.query('DELETE FROM players')
  await database.pool.query('DELETE FROM persons')
})

/** A made-up played match, with a report that is `klaar` unless `report` says otherwise. */
async function match(season: string, day: number, goalsAgainst: number, report: 'bezig' | 'geen' | 'klaar' = 'klaar') {
  const [{ insertId }] = await database.db.insert(matches).values(
    await withClubs(database.db, [
      {
        competition: 'Eredivisie' as const,
        goalsAgainst,
        goalsFor: 1,
        home: true,
        kickoffAt: new Date(`2003-09-${String(day).padStart(2, '0')}T12:30:00Z`),
        matchDate: `2003-09-${String(day).padStart(2, '0')}`,
        opponent: 'Oefenstad AZ',
        round: `Speelronde ${day}`,
        season,
        status: 'played' as const,
      },
    ]),
  )

  if (report !== 'geen') {
    await database.db.insert(matchReports).values({ matchId: insertId, status: report })
  }

  return insertId
}

const appear = async (matchId: number, playerId: number, shirtNumber: number, starter = true) => {
  const [{ insertId }] = await database.db
    .insert(matchAppearances)
    .values({ matchId, ours: true, place: 1, playerId, shirtNumber, sourceName: `Speler ${shirtNumber}`, starter })

  return insertId
}

describe('an assist of which we do not know the goal (#2840)', () => {
  it('counts in his seasons and his list, and for the limit of the team', async () => {
    const [{ insertId: personId }] = await database.db.insert(persons).values({ name: 'Verzonnen Aangever' })
    const [{ insertId: playerId }] = await database.db
      .insert(players)
      .values({ personId, searchTerm: 'aangever', season: '2003/04', sourceName: 'Verzonnen Aangever' })
    const only = await match('2003/04', 1, 0)

    await appear(only, playerId, 7)
    await database.db.insert(matchGoals).values({ matchId: only, minute: 10, ours: true, sourceName: 'Iemand' })
    await database.db.insert(matchReportedAssists).values({ assists: 1, matchId: only, playerId })

    const facts = await readPlayerSeasonFacts(personId)

    expect(facts.fromStatsApi).toBe(true)
    expect(facts.assists).toMatchObject([{ matchId: only, minute: null, season: '2003/04', unplaced: true }])
    expect(facts.teamAssists).toMatchObject([{ assisted: 1, goals: 1, known: 1 }])
    expect(assistsKnownInSeason(facts, '2003/04')).toBe(true)
    expect(playerSeasonsOf(facts)[0]?.assists).toBe(1)
    expect(assistSeasonsOf(facts)[0]?.count).toBe(1)

    const figures = await getSeasonReportFigures('2003/04', 'all')

    expect(figures.fromStatsApi).toBe(true)
    expect(figures.players.find((player) => player.playerId === playerId)?.assists).toBe(1)
  })
})

describe('reading every person at once', () => {
  it('counts the matches and clean sheets as reading one person does', async () => {
    const [{ insertId: personId }] = await database.db.insert(persons).values({ name: 'Verzonnen Keeper' })
    const [{ insertId: playerId }] = await database.db
      .insert(players)
      .values({ personId, searchTerm: 'keeper', season: '2003/04', sourceName: 'Verzonnen Keeper' })
    const [{ insertId: laterId }] = await database.db
      .insert(players)
      .values({ personId, searchTerm: 'keeper', season: '2004/05', sourceName: 'Verzonnen Keeper' })
    const clean = await match('2003/04', 1, 0)
    const beaten = await match('2003/04', 2, 2)
    const sentOff = await match('2003/04', 3, 0)
    const bench = await match('2003/04', 4, 0)
    // A season with a report of one match only, so the table of Wikipedia counts.
    await match('2004/05', 5, 0)
    await match('2004/05', 6, 0, 'geen')
    await appear(clean, playerId, 1)
    await appear(beaten, playerId, 1)
    const red = await appear(sentOff, playerId, 1)
    await appear(bench, playerId, 1, false)
    await database.db
      .insert(matchCards)
      .values({ appearanceId: red, kind: 'rood', matchId: sentOff, minute: 80, ours: true })
    await database.db.insert(playerSeasonStats).values({
      appearances: 30,
      assists: 4,
      competition: 'Eredivisie',
      goals: 6,
      playerId: laterId,
      season: '2004/05',
    })
    await fillLineUps(database.db, short)

    const single = await readFacts(personId)
    const every = await readEveryPlayerFacts()

    expect(every.fromStatsApi).toBe(false)
    const figures = (facts: typeof single, only?: Parameters<typeof playerSeasonsOf>[1]) =>
      playerSeasonsOf(facts, only).map(({ cleanSheets, played, season, source }) => ({
        cleanSheets,
        played,
        season,
        source,
      }))
    const own = every.persons.get(personId)!

    expect(figures(own)).toEqual(figures(single))
    expect(figures(own, ['Eredivisie'])).toEqual(figures(single, ['Eredivisie']))
    expect(figures(own)).toEqual([
      { cleanSheets: undefined, played: 30, season: '2004/05', source: 'wikipedia' },
      { cleanSheets: 1, played: 3, season: '2003/04', source: 'lineups' },
    ])
    expect(every.matches.map(({ counted, matchDate }) => [matchDate, counted])).toEqual([
      ['2003-09-01', true],
      ['2003-09-02', true],
      ['2003-09-03', true],
      ['2003-09-04', true],
      ['2003-09-05', true],
      ['2003-09-06', false],
    ])
  })
})

describe('reading the seasons of a person', () => {
  it('counts every goal once, whichever way it belongs to him, and no own goal or goal against us', async () => {
    const [{ insertId: personId }] = await database.db.insert(persons).values({ name: 'Verzonnen Keeper' })
    const [{ insertId: playerId }] = await database.db
      .insert(players)
      .values({ personId, searchTerm: 'keeper', season: '2003/04', shirtNumber: 9, sourceName: 'Verzonnen Keeper' })
    const first = await match('2003/04', 1, 0)
    const second = await match('2003/04', 2, 2)
    const third = await match('2003/04', 3, 1, 'bezig')
    const fourth = await match('2003/04', 4, 1, 'geen')
    const inFirst = await appear(first, playerId, 9)
    const inSecond = await appear(second, playerId, 9)
    // A team-mate with a page of his own, who gave him an assist in the first match.
    const [{ insertId: mateId }] = await database.db
      .insert(persons)
      .values({ name: 'Verzonnen Maat', slug: 'verzonnen-maat' })
    const [{ insertId: matePlayerId }] = await database.db
      .insert(players)
      .values({ personId: mateId, searchTerm: 'maat', season: '2003/04', sourceName: 'Verzonnen Maat' })
    const mateInFirst = await appear(first, matePlayerId, 8)

    await appear(third, playerId, 9)

    const ours = { ours: true, sourceName: 'Keeper' }

    await database.db.insert(matchGoals).values([
      // The three ways to him, and a goal that has all three: each counts once.
      { ...ours, assistAppearanceId: mateInFirst, matchId: first, personId },
      { ...ours, matchId: first, playerId },
      { ...ours, appearanceId: inFirst, matchId: first },
      { ...ours, appearanceId: inSecond, matchId: second, personId, playerId },
      // An own goal, a goal against us and a goal of somebody else do not count.
      { ...ours, matchId: second, ownGoal: true, personId },
      { matchId: second, ours: false, personId, sourceName: 'Tegenstander' },
      { ...ours, matchId: fourth, sourceName: 'Ander' },
      // A goal of somebody else that he gave the assist for.
      { ...ours, assistAppearanceId: inSecond, matchId: second, sourceName: 'Ander' },
    ])
    await database.db
      .insert(matchCards)
      .values({ appearanceId: inFirst, kind: 'geel-rood', matchId: first, minute: 80, ours: true })
    await database.db
      .insert(playerSeasonStats)
      .values({ appearances: 30, assists: 4, competition: 'Eredivisie', goals: 6, playerId, season: '2003/04' })

    const facts = await readPlayerSeasonFacts(personId)

    expect(facts.players).toEqual([{ previousShirtNumber: null, season: '2003/04', shirtNumber: 9 }])
    expect(facts.matchCounts).toEqual([
      {
        gapCompetitions: ['Eredivisie'],
        played: 4,
        reported: 3,
        season: '2003/04',
        unknownResults: 0,
        unknownScorers: 4,
      },
    ])
    // The appearance in the report that is bezig counts too.
    expect(facts.appearances).toEqual([
      expect.objectContaining({ goalsAgainst: 0, red: true, season: '2003/04', starter: true, yellow: true }),
      expect.objectContaining({ goalsAgainst: 2, red: false, season: '2003/04', starter: true, yellow: false }),
      expect.objectContaining({ goalsAgainst: 1, red: false, season: '2003/04', starter: true, yellow: false }),
    ])
    expect(facts.appearances[0]?.match).toMatchObject({ opponent: expect.any(String), season: '2003/04' })
    expect(facts.goals).toHaveLength(4)
    // With the match and the minute of the goal, for the page of his assists (#2526).
    expect(facts.assists).toEqual([
      expect.objectContaining({ match: expect.objectContaining({ id: second }), minute: null }),
    ])
    // The goals of the matches that count, with those that have an assist.
    expect(facts.teamAssists).toEqual([
      { assisted: 2, competition: 'Eredivisie', goals: 5, known: 2, season: '2003/04' },
    ])
    // A goal with "Geen assist" is no goal of which the assist can be missing (#2300).
    await database.db.update(matchGoals).set({ noAssist: true }).where(eq(matchGoals.playerId, playerId))
    expect((await readPlayerSeasonFacts(personId)).teamAssists).toEqual([
      { assisted: 2, competition: 'Eredivisie', goals: 3, known: 2, season: '2003/04' },
    ])
    expect(facts.appearances[0]?.cards).toEqual([{ kind: 'geel-rood', minute: 80, stoppage: null }])
    // The assists of his goals, with the page of the player who gave it.
    expect(facts.assistGivers).toEqual([{ name: 'Verzonnen Maat', slug: 'verzonnen-maat' }])
    expect(facts.tables).toEqual([{ appearances: 30, assists: 4, season: '2003/04' }])
    expect(playerSeasonsOf(facts)[0]).toMatchObject({ goals: 4, source: 'wikipedia' })
    // The played matches of the club in his season, with or without a report that is klaar.
    expect([...(facts.clubMatches ?? [])].sort((a, b) => a.id - b.id)).toEqual([
      {
        competition: 'Eredivisie',
        counted: true,
        extraTime: false,
        id: first,
        matchDate: '2003-09-01',
        season: '2003/04',
      },
      {
        competition: 'Eredivisie',
        counted: true,
        extraTime: false,
        id: second,
        matchDate: '2003-09-02',
        season: '2003/04',
      },
      {
        competition: 'Eredivisie',
        counted: true,
        extraTime: false,
        id: third,
        matchDate: '2003-09-03',
        season: '2003/04',
      },
      {
        competition: 'Eredivisie',
        counted: false,
        extraTime: false,
        id: fourth,
        matchDate: '2003-09-04',
        season: '2003/04',
      },
    ])
  })

  it('says whether he stood in a report of TheStatsAPI', async () => {
    const [{ insertId: personId }] = await database.db.insert(persons).values({ name: 'Verzonnen Veld' })
    const [{ insertId: playerId }] = await database.db
      .insert(players)
      .values({ personId, searchTerm: 'veld', season: '2003/04', sourceName: 'Verzonnen Veld' })
    const first = await match('2003/04', 1, 0)

    await appear(first, playerId, 4)

    expect((await readPlayerSeasonFacts(personId)).fromStatsApi).toBe(false)

    const second = await match('2003/04', 2, 0, 'geen')

    await database.db.insert(matchReports).values({ matchId: second, source: statsApiReportSource, status: 'klaar' })
    await appear(second, playerId, 4)

    expect((await readPlayerSeasonFacts(personId)).fromStatsApi).toBe(true)
    expect((await readEveryPlayerFacts()).fromStatsApi).toBe(true)
  })

  it('has a substitution as a match he did not play to the end, and nothing for a person without a row', async () => {
    const [{ insertId: personId }] = await database.db.insert(persons).values({ name: 'Verzonnen Veld' })
    const [{ insertId: playerId }] = await database.db
      .insert(players)
      .values({ personId, searchTerm: 'veld', season: '2003/04', sourceName: 'Verzonnen Veld' })
    const first = await match('2003/04', 1, 0)
    const out = await appear(first, playerId, 4)
    const [{ insertId: other }] = await database.db
      .insert(matchAppearances)
      .values({ matchId: first, ours: true, place: 1, shirtNumber: 14, sourceName: 'Invaller', starter: false })

    await database.db
      .insert(matchSubstitutions)
      .values({ appearanceInId: other, appearanceOutId: out, matchId: first, minute: 60, ours: true })

    expect((await readPlayerSeasonFacts(personId)).appearances).toEqual([
      expect.objectContaining({
        cameOn: false,
        goalsAgainst: 0,
        red: false,
        season: '2003/04',
        starter: true,
        substituted: true,
      }),
    ])
    expect(await readPlayerSeasonFacts(personId + 1000)).toEqual({
      appearances: [],
      assists: [],
      clubMatches: [],
      clubSeasons: [],
      goals: [],
      matchCounts: [],
      minutes: [],
      players: [],
      tables: [],
      teamAssists: [],
    })
  })

  it('has a substitute who came on as played and one who stayed on the bench as not', async () => {
    const [{ insertId: personId }] = await database.db.insert(persons).values({ name: 'Verzonnen Bank' })
    const [{ insertId: playerId }] = await database.db
      .insert(players)
      .values({ personId, searchTerm: 'bank', season: '2003/04', sourceName: 'Verzonnen Bank' })
    const first = await match('2003/04', 1, 0)
    const second = await match('2003/04', 2, 0)
    const benched = await appear(first, playerId, 12, false)
    const cameOn = await appear(second, playerId, 12, false)
    const [{ insertId: out }] = await database.db
      .insert(matchAppearances)
      .values({ matchId: second, ours: true, place: 1, shirtNumber: 5, sourceName: 'Basisspeler', starter: true })

    await database.db
      .insert(matchSubstitutions)
      .values({ appearanceInId: cameOn, appearanceOutId: out, matchId: second, minute: 70, ours: true })

    const facts = await readPlayerSeasonFacts(personId)

    expect(facts.appearances.map(({ cameOn: came }) => came).sort()).toEqual([false, true])
    expect(benched).not.toBe(cameOn)
    expect(playerSeasonsOf(facts)[0]).toMatchObject({ played: 1, source: 'lineups' })
    expect(facts.appearances.filter((row) => row.cameOn).map(({ match: { id }, starter }) => [id, starter])).toEqual([
      [second, false],
    ])
  })
})

describe('reading the cards of a season page (#2729)', () => {
  it('lists our cards of a match without a report that counts, and counts no card twice', async () => {
    const [{ insertId: personId }] = await database.db.insert(persons).values({ name: 'Verzonnen Kaart' })

    await database.db
      .insert(players)
      .values({ personId, searchTerm: 'kaart', season: '2003/04', sourceName: 'Verzonnen Kaart' })

    const bare = await match('2003/04', 1, 0, 'geen')
    const reported = await match('2003/04', 2, 0)
    const card = { createdAt: new Date(), name: 'Kaart', ours: true, personId }

    await database.db.insert(matchUnreportedCards).values([
      { ...card, kind: 'geel', matchId: bare, minute: 60 },
      { ...card, kind: 'geel-rood', matchId: bare, minute: 64 },
      // Of the opponent, and of a match that has a report: neither is on the list.
      { ...card, kind: 'rood', matchId: bare, ours: false },
      { ...card, kind: 'geel', matchId: reported, minute: 10 },
    ])

    const facts = await readPlayerSeasonFacts(personId)

    expect(facts.unreportedCards?.map(({ kind, match: { id }, minute }) => [id, kind, minute])).toEqual([
      [bare, 'geel', 60],
      [bare, 'geel-rood', 64],
    ])
    // The yellow and the yellow-red card are one line that counts for two.
    expect(listCount(facts, 'cards', 'all')).toBe(2)
    expect(cardSeasonsOf(facts)[0]).toMatchObject({ incomplete: true, matches: [{ events: [{ kind: 'geel-rood' }] }] })
    // His seasons count them too (#2730): the match has one yellow and one red card.
    expect(playerSeasonsOf(facts)[0]).toMatchObject({ cardsPartly: true, red: 1, yellow: 1 })
    expect(playerSeasonsOf(facts, ['KNVB Beker'])[0]).toMatchObject({ cardsPartly: true })
    expect(playerCompetitionOptions(facts)).toEqual([])
  })

  it('counts the cards of a season without a report, in the competition asked for', async () => {
    const [{ insertId: personId }] = await database.db.insert(persons).values({ name: 'Verzonnen Kaart' })

    await database.db
      .insert(players)
      .values({ personId, searchTerm: 'kaart', season: '2003/04', sourceName: 'Verzonnen Kaart' })

    const card = { createdAt: new Date(), name: 'Kaart', ours: true, personId }

    await database.db
      .insert(matchUnreportedCards)
      .values({ ...card, kind: 'geel', matchId: await match('2003/04', 1, 0, 'geen') })

    const facts = await readPlayerSeasonFacts(personId)

    expect(playerSeasonsOf(facts)[0]).toMatchObject({ cardsPartly: true, red: 0, source: 'none', yellow: 1 })
    expect(playerSeasonsOf(facts, ['Eredivisie'])[0]).toMatchObject({ yellow: 1 })
    expect(playerSeasonsOf(facts, ['KNVB Beker'])[0]).toMatchObject({
      cardsPartly: true,
      red: undefined,
      yellow: undefined,
    })
  })
})

describe('a squad player with only cards, in a season without reports (#2730)', () => {
  it('has a table Per seizoen and the link to his cards', async () => {
    const [{ insertId: personId }] = await database.db.insert(persons).values({ name: 'Verzonnen Selectie' })

    // In the squad, without a line-up, a goal or a table of Wikipedia.
    await database.db
      .insert(players)
      .values({ inSquad: true, personId, searchTerm: 'selectie', season: '2003/04', sourceName: 'Verzonnen Selectie' })
    await database.db.insert(matchUnreportedCards).values({
      createdAt: new Date(),
      kind: 'geel',
      matchId: await match('2003/04', 1, 0, 'geen'),
      name: 'Selectie',
      ours: true,
      personId,
    })

    const facts = await readPlayerSeasonFacts(personId)

    expect(playerSeasonsTable(playerSeasonsOf(facts), false).columns.map(({ id }) => id)).toContain('yellow')
    expect(playerListLinks(facts, undefined, 'verzonnen-selectie', 'all')).toEqual([
      expect.objectContaining({ href: '/spelers/verzonnen-selectie/kaarten' }),
    ])
  })
})

describe('reading the cards of a season for the figures (#2730)', () => {
  it('adds the cards of the matches without a report to those of the reports', async () => {
    const [{ insertId: personId }] = await database.db.insert(persons).values({ name: 'Verzonnen Beide' })
    const [{ insertId: playerId }] = await database.db
      .insert(players)
      .values({ personId, searchTerm: 'beide', season: '2002/03', sourceName: 'Verzonnen Beide' })
    const reported = await match('2002/03', 1, 0)
    const bare = await match('2002/03', 2, 0, 'geen')
    const appearanceId = await appear(reported, playerId, 1, true)

    await database.db
      .insert(matchCards)
      .values({ appearanceId, kind: 'geel', matchId: reported, minute: 10, ours: true })
    await database.db
      .insert(matchUnreportedCards)
      .values({ createdAt: new Date(), kind: 'geel', matchId: bare, name: 'Beide', ours: true, personId })
    await fillLineUps(database.db, short)

    const figures = await getSeasonReportFigures('2002/03', 'all')

    expect(figures).toMatchObject({ known: 1, played: 2, unreported: { carded: new Set([playerId]) } })
    expect(figures.players.find((player) => player.playerId === playerId)).toMatchObject({
      matches: 1,
      yellowCards: 2,
    })
  })

  it('adds the cards of a report with a short line-up, each card once, when some matches have one (#2834)', async () => {
    const [{ insertId: personId }] = await database.db.insert(persons).values({ name: 'Verzonnen Half' })
    const [{ insertId: playerId }] = await database.db
      .insert(players)
      .values({ personId, searchTerm: 'half', season: '2006/07', sourceName: 'Verzonnen Half' })
    const full = await match('2006/07', 1, 0)
    const partly = await match('2006/07', 2, 0)

    short.push(partly)
    await appear(full, playerId, 1)
    const appearanceId = await appear(partly, playerId, 1)

    await database.db.insert(matchCards).values([
      { appearanceId, kind: 'geel', matchId: partly, minute: 10, ours: true },
      { appearanceId, kind: 'geel-rood', matchId: partly, minute: 80, ours: true },
    ])
    // The page of the season has the same two cards, and one under a name of nobody.
    const card = { createdAt: new Date(), matchId: partly, name: 'Half', ours: true, personId }

    await database.db.insert(matchUnreportedCards).values([
      { ...card, kind: 'geel' },
      { ...card, kind: 'geel-rood' },
      { ...card, kind: 'geel', name: 'Anders', personId: null },
    ])
    await fillLineUps(database.db, short)

    const cards = await readUnreportedCards(database.db, '2006/07', undefined, { incompleteReports: true })

    expect(cards?.players).toEqual([expect.objectContaining({ playerId, red: 1, yellow: 1 })])
    // The page has a second yellow card, of a name of nobody.
    expect(cards?.unattributed).toEqual({ red: 0, yellow: 1 })
    expect(cards?.fromReportsOnly).toBeUndefined()
    expect((await getSeasonReportFigures('2006/07', 'all')).players).toContainEqual(
      expect.objectContaining({ playerId, redCards: 1, yellowCards: 1 }),
    )
    // Without the option only the page counts.
    expect((await readUnreportedCards(database.db, '2006/07'))?.unattributed).toEqual({ red: 0, yellow: 1 })
  })

  it('says that no card comes from the page of the season, for its credit (#2834)', async () => {
    const [{ insertId: personId }] = await database.db.insert(persons).values({ name: 'Verzonnen Eigen' })
    const [{ insertId: playerId }] = await database.db
      .insert(players)
      .values({ personId, searchTerm: 'eigen', season: '2008/09', sourceName: 'Verzonnen Eigen' })
    const full = await match('2008/09', 1, 0)
    const partly = await match('2008/09', 2, 0)

    short.push(partly)
    await appear(full, playerId, 1)
    const appearanceId = await appear(partly, playerId, 1)

    await database.db.insert(matchCards).values({ appearanceId, kind: 'geel', matchId: partly, minute: 10, ours: true })
    await fillLineUps(database.db, short)

    const cards = await readUnreportedCards(database.db, '2008/09', undefined, { incompleteReports: true })

    expect(cards?.fromReportsOnly).toBe(true)
    expect((await getSeasonReportFigures('2008/09', 'all')).unreported?.fromReportsOnly).toBe(true)
  })

  it.each([
    ['the report', false, true],
    ['the page', true, false],
  ])('counts a card once when %s does not say whose it is (#2834)', async (_source, inReport, onPage) => {
    const [{ insertId: personId }] = await database.db.insert(persons).values({ name: 'Verzonnen Los' })
    const [{ insertId: playerId }] = await database.db
      .insert(players)
      .values({ personId, searchTerm: 'los', season: '2007/08', sourceName: 'Verzonnen Los' })
    const partly = await match('2007/08', 1, 0)

    short.push(partly)
    // The line of the report is linked to the player only when `inReport`.
    const [{ insertId: appearanceId }] = await database.db.insert(matchAppearances).values({
      matchId: partly,
      ours: true,
      place: 1,
      playerId: inReport ? playerId : null,
      shirtNumber: 1,
      sourceName: 'Los',
      starter: true,
    })

    await database.db.insert(matchCards).values({ appearanceId, kind: 'geel', matchId: partly, minute: 10, ours: true })
    await database.db.insert(matchUnreportedCards).values({
      createdAt: new Date(),
      kind: 'geel',
      matchId: partly,
      name: 'Los',
      ours: true,
      personId: onPage ? personId : null,
    })
    await fillLineUps(database.db, short)

    const cards = await readUnreportedCards(database.db, '2007/08', undefined, { incompleteReports: true })

    expect(cards?.players).toEqual([expect.objectContaining({ playerId, red: 0, yellow: 1 })])
    expect(cards?.unattributed).toEqual({ red: 0, yellow: 0 })
  })

  it('counts the cards of the matches without a report per player, and keeps those of no player apart', async () => {
    const [{ insertId: personId }] = await database.db.insert(persons).values({ name: 'Verzonnen Kaart' })
    const [{ insertId: playerId }] = await database.db
      .insert(players)
      .values({ personId, searchTerm: 'kaart', season: '2003/04', sourceName: 'Verzonnen Kaart' })
    const bare = await match('2003/04', 1, 0, 'geen')
    const reported = await match('2003/04', 2, 0)
    const card = { createdAt: new Date(), name: 'Kaart', ours: true, personId }

    await database.db.insert(matchUnreportedCards).values([
      { ...card, kind: 'geel', matchId: bare },
      { ...card, kind: 'geel-rood', matchId: bare },
      { ...card, kind: 'rood', matchId: bare, name: 'Onbekend', personId: null },
      // Of the opponent, and of a match that has a report: neither counts.
      { ...card, kind: 'rood', matchId: bare, ours: false },
      { ...card, kind: 'geel', matchId: reported },
    ])
    // One who left the squad without a match has no page: his card counts for the team only.
    const [{ insertId: gone }] = await database.db.insert(persons).values({ name: 'Verzonnen Vertrokken' })

    await database.db
      .insert(players)
      .values({ inSquad: false, personId: gone, searchTerm: 'weg', season: '2003/04', sourceName: 'Vertrokken' })
    await database.db.insert(matchUnreportedCards).values({ ...card, kind: 'geel', matchId: bare, personId: gone })
    await fillLineUps(database.db, short)

    const cards = await readUnreportedCards(database.db, '2003/04')

    expect(cards?.players).toEqual([expect.objectContaining({ playerId, red: 1, yellow: 1 })])
    expect(cards?.unattributed).toEqual({ red: 1, yellow: 1 })
    expect(await readUnreportedCards(database.db, '2003/04', ['KNVB Beker'])).toEqual({
      players: [],
      unattributed: { red: 0, yellow: 0 },
    })
    expect(await readUnreportedCards(database.db, '2004/05')).toBeUndefined()
  })
})

describe('reading what is complete of a season (#2444)', () => {
  it('counts the matches that lack a maker of a goal or a result', async () => {
    const [{ insertId: personId }] = await database.db.insert(persons).values({ name: 'Verzonnen Spits' })
    const [{ insertId: playerId }] = await database.db
      .insert(players)
      .values({ personId, searchTerm: 'spits', season: '2003/04', sourceName: 'Verzonnen Spits' })
    const known = await match('2003/04', 1, 0)
    const own = await match('2003/04', 2, 0)
    const named = await match('2003/04', 3, 0)

    await database.db.insert(matchGoals).values([
      { matchId: known, ours: true, playerId, sourceName: 'Spits' },
      // An own goal of an opponent has its maker too.
      { matchId: own, ours: true, ownGoal: true, sourceName: 'Tegenstander' },
      // A goal with only a name, which may be his.
      { matchId: named, ours: true, sourceName: 'Spits' },
    ])

    expect((await readPlayerSeasonFacts(personId)).matchCounts).toEqual([
      {
        gapCompetitions: ['Eredivisie'],
        played: 3,
        reported: 3,
        season: '2003/04',
        unknownResults: 0,
        unknownScorers: 1,
      },
    ])

    await database.db.insert(matches).values(
      await withClubs(database.db, [
        {
          competition: 'Eredivisie' as const,
          dateText: 'september 2003',
          home: true,
          matchDate: '2003-09-20',
          opponent: 'Oefenstad AZ',
          round: 'Speelronde 20',
          season: '2003/04',
          status: 'result_unknown' as const,
        },
      ]),
    )

    expect((await readPlayerSeasonFacts(personId)).matchCounts).toMatchObject([{ unknownResults: 1 }])
  })
})

describe('reading the matches of the club in a season (#2784)', () => {
  it('counts what was played and what is still to play, leaves out the cancelled and finds what the table has more', async () => {
    const [{ insertId: personId }] = await database.db.insert(persons).values({ name: 'Verzonnen Seizoen' })
    const [{ insertId: playerId }] = await database.db
      .insert(players)
      .values({ personId, searchTerm: 'seizoen', season: '2003/04', sourceName: 'Verzonnen Seizoen' })
    const first = await match('2003/04', 1, 0)

    await appear(first, playerId, 2)

    const other = (day: number, status: 'cancelled' | 'postponed' | 'result_unknown' | 'scheduled') => ({
      competition: 'Eredivisie' as const,
      dateText: 'een dag',
      home: true,
      matchDate: `2003-10-${String(day).padStart(2, '0')}`,
      opponent: 'Oefenstad AZ',
      round: `Speelronde ${day + 10}`,
      season: '2003/04',
      status,
    })

    await database.db
      .insert(matches)
      .values(
        await withClubs(database.db, [
          other(1, 'result_unknown'),
          other(2, 'scheduled'),
          other(3, 'postponed'),
          other(4, 'cancelled'),
        ]),
      )

    expect((await readPlayerSeasonFacts(personId)).clubSeasons).toEqual([{ played: 2, season: '2003/04', toPlay: 2 }])

    await database.db.insert(standings).values({
      club: 'sc Heerenveen',
      drawn: 0,
      goalDifference: 0,
      goalsAgainst: 0,
      goalsFor: 0,
      lost: 0,
      played: 34,
      points: 0,
      position: 1,
      season: '2003/04',
      validOn: '2004-05-01',
      won: 34,
    })

    const facts = await readPlayerSeasonFacts(personId)

    expect(facts.clubSeasons?.[0]?.missingLeague).toEqual({ played: 34, unknown: 32 })
    expect(playerSeasonsOf(facts)[0]?.club).toMatchObject({ absent: 0, played: 2, reported: 1 })
    // The card is of all competitions, so a choice of one has no matches of the club.
    expect(playerSeasonsOf(facts, ['Eredivisie'])[0]?.club).toBeUndefined()
    await database.db.delete(standings)
  })
})

describe('the season that is going on (#2784)', () => {
  it('has no gap, although its league table counts more matches than we have', async () => {
    const current = seasonOf(new Date())
    const [{ insertId: personId }] = await database.db.insert(persons).values({ name: 'Verzonnen Nu' })

    await database.db
      .insert(players)
      .values({ personId, searchTerm: 'nu', season: current, sourceName: 'Verzonnen Nu' })
    await match(current, 1, 0)
    await database.db.insert(standings).values({
      club: 'sc Heerenveen',
      drawn: 0,
      goalDifference: 0,
      goalsAgainst: 0,
      goalsFor: 0,
      lost: 0,
      played: 5,
      points: 0,
      position: 1,
      season: current,
      validOn: '2004-05-01',
      won: 5,
    })

    expect((await readPlayerSeasonFacts(personId)).clubSeasons).toEqual([{ played: 1, season: current, toPlay: 0 }])
    await database.db.delete(standings)
  })
})

describe('reading the minutes of a person', () => {
  it('counts them from every report with our line-up of eleven, finished or not', async () => {
    const [{ insertId: personId }] = await database.db.insert(persons).values({ name: 'Verzonnen Minuut' })
    const [{ insertId: playerId }] = await database.db
      .insert(players)
      .values({ personId, searchTerm: 'minuut', season: '2003/04', sourceName: 'Verzonnen Minuut' })
    // The other ten of the line-up, and a substitute.
    const teamMates = async (matchId: number, count: number) => {
      for (let number = 20; number < 20 + count; number += 1) {
        await database.db
          .insert(matchAppearances)
          .values({ matchId, ours: true, place: 1, shirtNumber: number, sourceName: `Maat ${number}`, starter: true })
      }
    }
    const substitute = async (matchId: number) => {
      const [{ insertId }] = await database.db
        .insert(matchAppearances)
        .values({ matchId, ours: true, place: 1, shirtNumber: 14, sourceName: 'Invaller', starter: false })

      return insertId
    }
    // Substituted after 60 minutes, in a finished report.
    const first = await match('2003/04', 1, 0)
    const wentOff = await appear(first, playerId, 4)

    await teamMates(first, 10)
    await database.db.insert(matchSubstitutions).values({
      appearanceInId: await substitute(first),
      appearanceOutId: wentOff,
      matchId: first,
      minute: 60,
      ours: true,
    })
    // Sent off after 30 minutes, in a report that is bezig.
    const second = await match('2003/04', 2, 0, 'bezig')
    const sentOff = await appear(second, playerId, 4)

    await teamMates(second, 10)
    await database.db
      .insert(matchCards)
      .values({ appearanceId: sentOff, kind: 'rood', matchId: second, minute: 30, ours: true })

    const complete = await readPlayerSeasonFacts(personId)

    expect(complete.matchCounts).toEqual([
      {
        gapCompetitions: ['Eredivisie'],
        played: 2,
        reported: 2,
        season: '2003/04',
        unknownResults: 0,
        unknownScorers: 2,
      },
    ])
    expect(complete.minutes.map(({ matchId, minutes }) => [matchId, minutes])).toEqual(
      expect.arrayContaining([
        [first, 60],
        [second, 30],
      ]),
    )
    // The other figures count both too, finished or not.
    expect(complete.appearances.map(({ match: { id } }) => id).sort()).toEqual([first, second].sort())
    expect(playerSeasonsOf(complete)[0]).toMatchObject({ minutes: 90, played: 2, red: 1, source: 'lineups' })

    // A match with ten of our line-up counts for nothing, so the season has no minutes.
    const third = await match('2003/04', 3, 0, 'bezig')

    await teamMates(third, 9)
    await appear(third, playerId, 4)
    short.push(third)

    const missing = await readPlayerSeasonFacts(personId)

    expect(missing.matchCounts).toEqual([
      {
        gapCompetitions: ['Eredivisie'],
        played: 3,
        reported: 2,
        season: '2003/04',
        unknownResults: 0,
        unknownScorers: 3,
      },
    ])
    expect(playerSeasonsOf(missing)[0]?.minutes).toBeUndefined()
  })

  it('gives the same figures as the overview pages and the list of cards, also for a report that is bezig', async () => {
    const [{ insertId: personId }] = await database.db.insert(persons).values({ name: 'Verzonnen Speler' })
    const [{ insertId: playerId }] = await database.db
      .insert(players)
      .values({ personId, searchTerm: 'speler', season: '2003/04', sourceName: 'Verzonnen Speler' })
    const first = await match('2003/04', 1, 0)
    const second = await match('2003/04', 2, 0, 'bezig')
    const third = await match('2003/04', 3, 2, 'bezig')
    const inFirst = await appear(first, playerId, 9)
    const inSecond = await appear(second, playerId, 9)
    const inThird = await appear(third, playerId, 9, false)
    // A team-mate who makes way for him in the third match.
    const [{ insertId: mateOff }] = await database.db
      .insert(matchAppearances)
      .values({ matchId: third, ours: true, place: 1, shirtNumber: 8, sourceName: 'Maat', starter: true })

    await database.db
      .insert(matchSubstitutions)
      .values({ appearanceInId: inThird, appearanceOutId: mateOff, matchId: third, minute: 70, ours: true })
    await database.db.insert(matchGoals).values([
      { appearanceId: inSecond, matchId: second, ours: true, sourceName: 'Speler' },
      { assistAppearanceId: inThird, matchId: third, ours: true, sourceName: 'Ander' },
    ])
    await database.db.insert(matchCards).values([
      { appearanceId: inFirst, kind: 'geel', matchId: first, minute: 10, ours: true },
      // A yellow and a yellow-red card in one match: 1 yellow and 1 red everywhere (#2638).
      { appearanceId: inSecond, kind: 'geel', matchId: second, minute: 20, ours: true },
      { appearanceId: inSecond, kind: 'geel-rood', matchId: second, minute: 80, ours: true },
    ])

    const facts = await readPlayerSeasonFacts(personId)
    const own = playerSeasonsOf(facts)[0]
    const overview = (await readPlayerReportStats(database.db, '2003/04')).find((row) => row.playerId === playerId)

    expect(overview).toMatchObject({ assists: 1, goals: 1, matches: 3, starts: 2 })
    expect({
      assists: own?.assists,
      cleanSheets: own?.cleanSheets,
      goals: own?.goals,
      minutes: own?.minutes,
      played: own?.played,
      red: own?.red,
      started: own?.started,
      yellow: own?.yellow,
    }).toEqual({
      assists: overview?.assists,
      cleanSheets: overview?.cleanSheets,
      goals: overview?.goals,
      minutes: overview?.minutes,
      played: overview?.matches,
      red: overview?.redCards ?? 0,
      started: overview?.starts,
      yellow: overview?.yellowCards ?? 0,
    })
    expect([own?.yellow, own?.red]).toEqual([2, 1])
    expect(cardSeasonsOf(facts).map((season) => season.count)).toEqual([3])
    expect(listCount(facts, 'cards', 'all')).toBe(3)
  })
})
