import type { TestDatabase } from '@fansite/db/test-database'

import {
  adminUsers,
  matches,
  matchRecords,
  matchUnrecordedCards,
  oldSiteRecordSource,
  stadiums,
  statsApiRecordSource,
} from '@fansite/db/schema'
import { readSeasonCoverage } from '@fansite/db/season-coverage'
import { createTestDatabase } from '@fansite/db/test-database'
import { eq } from 'drizzle-orm'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { unusualFormationsPath } from './formations'
import {
  fieldDifferencesPath,
  matchQualityPath,
  playerQualityPath,
  seasonHasPlayers,
  statDifferencesPath,
} from './quality'
import { addQualitySeason, season } from './quality-fixtures'
import { countGapsBySeason, misses, nextWithGap, readMatchGaps, seasonTablePath } from './quality-table'

let database: TestDatabase
let ids: Awaited<ReturnType<typeof addQualitySeason>>

beforeAll(async () => {
  database = await createTestDatabase()
  ids = await addQualitySeason(database.db)
})

afterAll(async () => {
  await database?.drop()
})

const now = new Date('2006-10-01T12:00:00Z')
const gapsOf = async (of = season) =>
  new Map((await readMatchGaps(database.db, of, now)).map((match) => [match.id, match.gaps]))

describe('the gaps of the matches of a season (#1163)', () => {
  it('has a ? for goals when the result has goals and the list has none, and not for a 0-0', async () => {
    const gaps = await gapsOf()

    expect(gaps.get(ids.withoutGoals)?.doelpunten).toEqual({ sign: '?', total: 1 })
    expect(gaps.get(ids.goalless)?.doelpunten).toBeUndefined()
    expect((await gapsOf('2006/07')).get(ids.later)?.doelpunten).toEqual({ sign: '?', total: 1 })
  })

  it('counts the goals of ours without a player, and not an own goal of ours or a goal of the opponent', async () => {
    const gaps = await gapsOf()

    expect(gaps.get(ids.unlinked)?.doelpunten).toEqual({ sign: '2', total: 2 })
    expect(gaps.get(ids.unfinished)?.doelpunten).toBeUndefined()
    expect(gaps.get(ids.complete)?.doelpunten).toBeUndefined()
  })

  it('has … for a record that is not finished, and ? for no record', async () => {
    const gaps = await gapsOf()

    expect(gaps.get(ids.unfinished)?.gegevens).toEqual({ sign: '…', total: 1 })
    expect(gaps.get(ids.complete)?.gegevens).toBeUndefined()
    expect(gaps.get(ids.withoutGoals)?.gegevens).toEqual({ sign: '?', total: 1 })
  })

  it('has ! for places to check until an editor saves the record (#2201)', async () => {
    const [{ insertId: userId }] = await database.db
      .insert(adminUsers)
      .values({ email: 'redactie@example.org', role: 'editor' })
    const plaatsen = async (record: Partial<typeof matchRecords.$inferInsert>) => {
      await database.db
        .update(matchRecords)
        .set({ formationOurs: null, savedBy: null, source: null, ...record })
        .where(eq(matchRecords.matchId, ids.complete))

      return (await gapsOf()).get(ids.complete)?.plaatsen
    }
    const check = { sign: '!', total: 1 }

    expect(await plaatsen({})).toBeUndefined()
    expect(await plaatsen({ source: statsApiRecordSource })).toEqual(check)
    expect(await plaatsen({ savedBy: userId, source: statsApiRecordSource })).toBeUndefined()
    expect(await plaatsen({ formationOurs: '4-3-3', source: oldSiteRecordSource })).toEqual(check)
    expect(await plaatsen({ source: oldSiteRecordSource })).toBeUndefined()
    expect(await plaatsen({ formationOurs: '4-3-3', savedBy: userId, source: oldSiteRecordSource })).toBeUndefined()

    await plaatsen({})
    await database.db.delete(adminUsers).where(eq(adminUsers.id, userId))
  })

  it('counts the changes that wait, and the facts that are empty', async () => {
    const gaps = await gapsOf()

    expect(gaps.get(ids.waiting)?.wacht).toEqual({ sign: '2', total: 2 })
    expect(gaps.get(ids.complete)?.wacht).toBeUndefined()
    expect(gaps.get(ids.complete)?.details).toEqual({ sign: '2', total: 2 })
  })

  it('has a ? in Stadion for a played match without a stadium, even one with a name (#1307)', async () => {
    const [{ insertId: stadiumId }] = await database.db.insert(stadiums).values({})
    const stadion = async () => (await gapsOf()).get(ids.complete)?.stadion

    expect(await stadion()).toEqual({ sign: '?', total: 1 })

    // The name of the source is there, but no stadium answers to it: the editors choose one.
    await database.db.update(matches).set({ stadium: 'Oefenstadion' }).where(eq(matches.id, ids.complete))
    expect(await stadion()).toEqual({ sign: '?', total: 1 })

    // The stadium is no longer a fact of Details, so it does not count there twice.
    expect((await gapsOf()).get(ids.complete)?.details).toEqual({ sign: '2', total: 2 })

    await database.db.update(matches).set({ stadiumId }).where(eq(matches.id, ids.complete))
    expect(await stadion()).toBeUndefined()

    await database.db.update(matches).set({ stadium: null, stadiumId: null }).where(eq(matches.id, ids.complete))
  })

  it('has no stadium gap for a match that was not played', async () => {
    await database.db
      .update(matches)
      .set({ goalsAgainst: null, goalsFor: null, status: 'scheduled' })
      .where(eq(matches.id, ids.complete))
    expect((await gapsOf()).get(ids.complete)?.stadion).toBeUndefined()
    await database.db
      .update(matches)
      .set({ goalsAgainst: 1, goalsFor: 2, status: 'played' })
      .where(eq(matches.id, ids.complete))
  })

  it('has a ? for the kick-off and the line-up of a played match without them', async () => {
    const gaps = await gapsOf()

    expect(gaps.get(ids.complete)?.aftrap).toEqual({ sign: '?', total: 1 })
    expect(gaps.get(ids.complete)?.opstelling).toEqual({ sign: '?', total: 1 })
    expect(gaps.get(ids.complete)?.uitslag).toBeUndefined()
  })

  it('counts as many goals and records as the coverage of the season', async () => {
    const coverage = (await readSeasonCoverage(database.db, now)).find((row) => row.season === season)
    const rows = await readMatchGaps(database.db, season, now)

    expect(rows.filter((row) => row.gaps.doelpunten?.sign === '?')).toHaveLength(coverage?.playedWithoutGoalList ?? -1)
    expect(rows.filter((row) => row.gaps.gegevens?.sign === '…')).toHaveLength(
      (coverage?.records ?? 0) - (coverage?.recordsDone ?? 0),
    )
    expect(
      rows.reduce((sum, row) => sum + (row.gaps.doelpunten?.sign === '?' ? 0 : (row.gaps.doelpunten?.total ?? 0)), 0),
    ).toBe(coverage?.goalsWithoutPlayer)
  })

  it('counts the matches of each season and the ones with a gap in each column', async () => {
    const counts = countGapsBySeason(await readMatchGaps(database.db, undefined, now))

    expect(counts.get(season)).toMatchObject({ columns: { doelpunten: 2, gegevens: 5, wacht: 1 }, matches: 6 })
    expect(counts.get('2006/07')?.matches).toBe(1)
  })

  it('lacks the cards of a played match without a record and without a card of Wikipedia (#3061)', async () => {
    const lacking = async () =>
      (await readMatchGaps(database.db, season, now)).filter((match) => misses(match, 'kaarten')).map(({ id }) => id)

    // A record, finished or not, says what the cards were, also when there were none.
    expect(await lacking()).toEqual([ids.goalless, ids.withoutGoals, ids.unlinked, ids.waiting])

    await database.db
      .insert(matchUnrecordedCards)
      .values({ createdAt: now, kind: 'geel', matchId: ids.goalless, name: 'Sanne Spits', ours: true })
    expect(await lacking()).toEqual([ids.withoutGoals, ids.unlinked, ids.waiting])
    await database.db.delete(matchUnrecordedCards)
  })

  it('lacks the attendance and the referee each on its own (#3061)', async () => {
    await database.db.update(matches).set({ attendance: 12_000 }).where(eq(matches.id, ids.complete))

    const match = (await readMatchGaps(database.db, season, now)).find(({ id }) => id === ids.complete)!

    expect(misses(match, 'toeschouwers')).toBe(false)
    expect(misses(match, 'scheidsrechter')).toBe(true)
    await database.db.update(matches).set({ attendance: null }).where(eq(matches.id, ids.complete))
  })

  it('finds the next match with a gap in a column, going round the season', async () => {
    const rows = await readMatchGaps(database.db, season, now)

    expect(nextWithGap(rows, ids.withoutGoals, 'doelpunten')?.id).toBe(ids.unlinked)
    expect(nextWithGap(rows, ids.unlinked, 'doelpunten')?.id).toBe(ids.withoutGoals)
    expect(nextWithGap(rows, ids.waiting, 'wacht')).toBeUndefined()
  })
})

describe('the addresses of the table', () => {
  it('has the quality of the matches under Wedstrijden, and the other lists where they were (#1304)', () => {
    expect(matchQualityPath).toBe('/beheer/wedstrijden/kwaliteit')
    expect(unusualFormationsPath).toBe('/beheer/wedstrijden/kwaliteit/formaties')
  })

  it('has the quality of the players and persons under Spelers, with the season after the name of the list (#1305)', () => {
    expect(playerQualityPath).toBe('/beheer/spelers/kwaliteit')
    expect(statDifferencesPath('2026/27')).toBe('/beheer/spelers/kwaliteit/spelerscijfers/2026-27')
    expect(fieldDifferencesPath('2026/27')).toBe('/beheer/spelers/kwaliteit/spelersgegevens/2026-27')
  })

  it('names the season, and the column and the notice when given', () => {
    expect(seasonTablePath('2005/06')).toBe('/beheer/wedstrijden/kwaliteit/2005-06')
    expect(seasonTablePath('2005/06', 'doelpunten', 'kolom-compleet')).toBe(
      '/beheer/wedstrijden/kwaliteit/2005-06?kolom=doelpunten&gedaan=kolom-compleet',
    )
  })
})

describe('the players of a season', () => {
  it('knows whether a season has a player to choose from', async () => {
    expect(await seasonHasPlayers(database.db, season)).toBe(true)
    expect(await seasonHasPlayers(database.db, '2006/07')).toBe(false)
  })
})
