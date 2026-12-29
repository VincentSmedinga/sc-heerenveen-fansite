import type { TestDatabase } from '@fansite/db/test-database'

import { withClubs } from '@fansite/db/clubs'
import {
  adminUsers,
  matchAppearances,
  matches,
  matchGoals,
  matchReports,
  persons,
  personSlugs,
  players,
} from '@fansite/db/schema'
import { createTestDatabase } from '@fansite/db/test-database'
import { eq } from 'drizzle-orm'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { createAccount } from '#src/beheer/accounts'
import { emptyPlayerValues } from '#src/beheer/player-fields'
import { formDataOf, report, squadOf } from '#src/beheer/report-fixtures'
import { sessionCookieName } from '#src/beheer/require-role'
import { startSession } from '#src/beheer/sessions'

import { submitPlayer } from './app/beheer/spelers/actions'
import { submitReport } from './app/beheer/wedstrijden/[id]/gegevens/actions'
import { playerMetadata, PlayerPageView } from './app/spelers/player-page'
import { forgetPlayerPages, playerCacheMilliseconds } from './player-cache'
import { loadPlayerPage } from './player-page'
import { loadPlayerRatings } from './player-ratings'
import { readStories } from './stories-read'
import { withoutIcons } from './without-icons'

// The page of a player from the memory of the server (#2367), with the real queries.

const { jar } = vi.hoisted(() => ({ jar: new Map<string, string>() }))

vi.mock('next/headers', () => ({
  cookies: () =>
    Promise.resolve({ get: (name: string) => (jar.has(name) ? { name, value: jar.get(name) } : undefined) }),
}))
vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('not found')
  },
  permanentRedirect: (url: string) => {
    throw new Error(`moved to ${url}`)
  },
  redirect: (url: string) => {
    throw new Error(`redirect to ${url}`)
  },
}))
vi.mock('#src/database', () => ({ getDatabase: () => database }))

let database: TestDatabase
let matchId: number
let personId: number

beforeAll(async () => {
  database = await createTestDatabase()
})

afterAll(async () => {
  vi.useRealTimers()
  vi.unstubAllEnvs()
  await database?.drop()
})

const season = '2019/20'

const match = (day: string, round: string, of = season) => ({
  competition: 'Eredivisie' as const,
  goalsAgainst: 1,
  goalsFor: 2,
  home: true,
  kickoffAt: new Date(`${day}T12:30:00Z`),
  matchDate: day,
  opponent: 'Oefenstad AZ',
  round,
  season: of,
  status: 'played' as const,
})

beforeEach(async () => {
  vi.useRealTimers()
  vi.stubEnv('SITE_ENV', 'production')
  forgetPlayerPages()
  jar.clear()
  for (const table of ['audit_log', 'match_changes', 'matches', 'players', 'persons']) {
    await database.pool.query(`DELETE FROM ${table}`)
  }
  await database.db.delete(adminUsers)
  await createAccount(database.db, 'sanne@example.org', 'editor', '')

  const [user] = await database.db.select().from(adminUsers)

  jar.set(sessionCookieName, await startSession(database.db, user!.id))

  const [inserted] = await database.db
    .insert(persons)
    .values({ familyName: 'Voorbeeld', givenName: 'Jan', name: 'Jan Voorbeeld', slug: 'jan-voorbeeld' })
    .$returningId()

  personId = inserted!.id
  await database.db.insert(personSlugs).values({ personId, slug: 'jan-voorbeeld' })

  // Fourteen players of the season; number 9 is Jan, who also has an earlier season.
  await database.db.insert(players).values(
    squadOf(1).map((player) => ({
      ...(player.shirtNumber === 9 ? { personId, position: 'middenvelder' as const } : {}),
      searchTerm: player.name,
      season,
      shirtNumber: player.shirtNumber,
      sourceName: player.shirtNumber === 9 ? 'Jan Voorbeeld' : player.name,
    })),
  )
  await database.db
    .insert(players)
    .values({ personId, searchTerm: 'voorbeeld', season: '2018/19', shirtNumber: 9, sourceName: 'Jan Voorbeeld' })

  const values = await withClubs(database.db, [
    match('2018-09-01', 'Speelronde 4', '2018/19'),
    match('2019-09-01', 'Speelronde 5'),
    match('2019-09-08', 'Speelronde 6'),
  ])
  const ids = await database.db.insert(matches).values(values).$returningId()
  const his = await database.db.select().from(players).where(eq(players.personId, personId))

  // The first two matches have a report with him, and a goal of his. The third has none yet.
  for (const [index, { id }] of ids.slice(0, 2).entries()) {
    await database.db.insert(matchReports).values({ matchId: id, status: 'klaar' })
    await database.db.insert(matchAppearances).values({
      matchId: id,
      ours: true,
      place: 1,
      playerId: his.find((row) => row.season === (index === 0 ? '2018/19' : season))!.id,
      shirtNumber: 9,
      sourceName: 'Jan Voorbeeld',
      starter: true,
    })
    await database.db
      .insert(matchGoals)
      .values({ matchId: id, minute: 10, ours: true, personId, sourceName: 'Voorbeeld' })
  }
  matchId = ids[2]!.id
})

const render = async (slug = 'jan-voorbeeld') =>
  withoutIcons(renderToStaticMarkup(await PlayerPageView({ searchParams: Promise.resolve({}), slug })))

/** The statements the pool is asked while `run` runs. */
async function statements(run: () => Promise<unknown>) {
  const query = vi.spyOn(database.pool, 'query')
  const execute = vi.spyOn(database.pool, 'execute')

  try {
    await run()

    return [...query.mock.calls, ...execute.mock.calls].map(([first]) =>
      typeof first === 'string' ? first : (first as { sql: string }).sql,
    )
  } finally {
    query.mockRestore()
    execute.mockRestore()
  }
}

/** What the page still reads of the fans, which is never kept. */
const fanStatements = () => statements(() => Promise.all([loadPlayerRatings(personId), readStories({ personId })]))

describe('the kept page of a player', () => {
  it('reads only the ratings and the stories on a second view, and nothing for the metadata', async () => {
    let first = ''
    let second = ''
    const cold = await statements(async () => (first = await render()))
    const warm = await statements(async () => {
      second = await render()
      await playerMetadata('jan-voorbeeld')
    })

    expect(warm.toSorted()).toEqual((await fanStatements()).toSorted())
    expect(cold.length).toBeGreaterThan(warm.length)
    expect(second).toBe(first)
    expect(first).toContain('Jan Voorbeeld')
  })

  it('reads again after the period', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    await render()
    const kept = await statements(() => render())
    vi.setSystemTime(Date.now() + playerCacheMilliseconds)
    const later = await statements(() => render())

    expect(later.length).toBeGreaterThan(kept.length)
  })

  it('keeps no address of nobody, no old address and no failure', async () => {
    await database.db.insert(personSlugs).values({ personId, slug: 'jan-oud' })

    for (const slug of ['niemand', 'jan-oud']) {
      await loadPlayerPage(slug)

      expect(await statements(() => loadPlayerPage(slug))).not.toEqual([])
    }

    const query = vi.spyOn(database.pool, 'query').mockRejectedValueOnce(new Error('no database') as never)
    const execute = vi.spyOn(database.pool, 'execute').mockRejectedValueOnce(new Error('no database') as never)

    await expect(loadPlayerPage('jan-voorbeeld')).resolves.toMatchObject({ kind: 'error' })
    query.mockRestore()
    execute.mockRestore()

    await expect(loadPlayerPage('jan-voorbeeld')).resolves.toMatchObject({ kind: 'found' })
  })

  it('shows a report an editor saves on the next view', async () => {
    const before = await render()
    const squad = (await database.db.select().from(players).where(eq(players.season, season))).map((player) => ({
      id: player.id,
      name: player.sourceName,
      shirtNumber: player.shirtNumber,
    }))
    const values = report(squad.toSorted((a, b) => (a.shirtNumber ?? 0) - (b.shirtNumber ?? 0)))

    await expect(
      submitReport(matchId, undefined, { errors: {}, values, version: 0, warnings: {} }, formDataOf(values)),
    ).rejects.toThrow('gedaan=')

    const after = await render()

    expect(after).not.toBe(before)
  })

  it('shows a player an editor saves on the next view', async () => {
    const before = await render()
    const [row] = (await database.db.select().from(players).where(eq(players.personId, personId))).filter(
      (player) => player.season === season,
    )
    const formData = new FormData()

    for (const [name, value] of Object.entries({
      ...emptyPlayerValues,
      achternaam: 'Veranderd',
      positie: 'middenvelder',
      rugnummer: '9',
      voornaam: 'Jan',
    })) {
      formData.set(name, value)
    }
    await expect(submitPlayer(row!.id, { errors: {}, values: emptyPlayerValues }, formData)).rejects.toThrow(
      'gedaan=opgeslagen',
    )

    // His name has a new address, and the old one leads there: the page was read again.
    await expect(render()).rejects.toThrow('moved to /spelers/jan-veranderd')
    expect(await render('jan-veranderd')).toContain('Veranderd')
    expect(before).not.toContain('Veranderd')
  })
})
