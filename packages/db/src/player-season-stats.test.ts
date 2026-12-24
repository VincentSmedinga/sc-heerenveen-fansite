import { eq } from 'drizzle-orm'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import type { NewPlayer } from './schema.ts'
import type { TestDatabase } from './test-database.ts'

import { players, playerSeasonStats } from './schema.ts'
import { createTestDatabase } from './test-database.ts'

const season = '2026/27'

const oyen: NewPlayer = {
  position: 'aanvaller',
  searchTerm: 'Oyen',
  season,
  sourceName: 'Luca Oyen',
  wikipediaPage: 'Luca Oyen',
}

describe('the numbers of the players', () => {
  let database: TestDatabase

  beforeAll(async () => {
    database = await createTestDatabase()
  })

  afterAll(async () => {
    // Undefined when the server wasn't there, which beforeAll has already reported.
    await database?.drop()
  })

  beforeEach(async () => {
    await database.pool.query('DELETE FROM players')
  })

  async function addPlayer(player: NewPlayer) {
    const [{ insertId }] = await database.db.insert(players).values(player)

    return insertId
  }

  describe('the table player_season_stats', () => {
    it('has one row for a player, a season and a competition', async () => {
      const playerId = await addPlayer(oyen)
      const row = { appearances: 8, assists: 1, competition: 'Eredivisie', goals: 2, playerId, season } as const

      await database.db.insert(playerSeasonStats).values(row)
      await database.db.insert(playerSeasonStats).values({ ...row, competition: 'KNVB Beker' })
      await database.db.insert(playerSeasonStats).values({ ...row, season: '2027/28' })

      await expect(database.db.insert(playerSeasonStats).values(row)).rejects.toThrow()
      expect(await database.db.select().from(playerSeasonStats)).toHaveLength(3)
    })

    it('only knows the competitions of the matches', async () => {
      const playerId = await addPlayer(oyen)

      await expect(
        database.pool.query(
          "INSERT INTO player_season_stats (player_id, season, competition, appearances, goals, assists) VALUES (?, '2026/27', 'Europa League', 1, 0, 0)",
          [playerId],
        ),
      ).rejects.toThrow()
    })

    it('needs a player, and goes with its player', async () => {
      const row = { appearances: 1, assists: 0, competition: 'Eredivisie', goals: 0, season } as const

      await expect(database.db.insert(playerSeasonStats).values({ ...row, playerId: 99999 })).rejects.toThrow()

      const playerId = await addPlayer(oyen)

      await database.db.insert(playerSeasonStats).values({ ...row, playerId })
      await database.db.delete(players).where(eq(players.id, playerId))

      expect(await database.db.select().from(playerSeasonStats)).toEqual([])
    })

    it('sets the moment of the change in UTC when nobody gives one', async () => {
      const playerId = await addPlayer(oyen)

      await database.db
        .insert(playerSeasonStats)
        .values({ appearances: 1, assists: 0, competition: 'Eredivisie', goals: 0, playerId, season })

      const [row] = await database.db.select().from(playerSeasonStats)

      expect(Math.abs((row?.updatedAt.getTime() ?? 0) - Date.now())).toBeLessThan(60_000)
    })
  })
})
