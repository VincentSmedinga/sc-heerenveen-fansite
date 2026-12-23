import type { TestDatabase } from '@fansite/db/test-database'

import { clubs, matches, persons, players, supporters, supporterStories } from '@fansite/db/schema'
import { createTestDatabase } from '@fansite/db/test-database'
import { eq } from 'drizzle-orm'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { getPreviewMatch, getPublicReport, getUnknownResultMatch } from '../report-data'
import { closeAccount } from './close-account'
import {
  deleteStory,
  findOwnPlayerStory,
  findOwnStory,
  findStoryMatch,
  isAtLimit,
  latestStoryMatchPath,
  listLatestStories,
  listPublicStories,
  listStories,
  saveStory,
  storyFigures,
} from './stories'

vi.mock('../report-data', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getPreviewMatch: vi.fn(),
  getPublicReport: vi.fn(),
  getUnknownResultMatch: vi.fn(),
}))

const now = new Date('2026-12-20T12:00:00Z')

let database: TestDatabase
let fan: number
let matchIds: number[]

beforeAll(async () => {
  database = await createTestDatabase()
})

afterAll(async () => {
  await database?.drop()
})

beforeEach(async () => {
  vi.spyOn(console, 'info').mockImplementation(() => undefined)
  await database.db.delete(supporters)
  await database.db.delete(matches)
  await database.db.delete(clubs)

  const [club] = await database.db.insert(clubs).values({ name: 'FC Twente', slug: 'fc-twente' })
  const [account] = await database.db
    .insert(supporters)
    .values({ email: 'fan@example.test', screenName: 'Testfan', screenNameKey: 'testfan' })

  fan = account.insertId
  matchIds = []

  for (let day = 1; day <= 12; day++) {
    const date = `2026-11-${String(day).padStart(2, '0')}`
    const [match] = await database.db.insert(matches).values({
      clubId: club.insertId,
      competition: 'Eredivisie',
      goalsAgainst: 1,
      goalsFor: 2,
      home: true,
      kickoffAt: new Date(`${date}T14:30:00Z`),
      matchDate: date,
      opponent: 'FC Twente',
      round: `Speelronde ${day}`,
      season: '2026/27',
      status: 'played',
    })

    matchIds.push(match.insertId)
  }
})

const send = (text: string, match = 0, at = now, mode: 'change' | 'create' = 'create') =>
  saveStory(database.db, { matchId: matchIds[match]!, mode, now: at, supporterId: fan, text })

const stories = () => database.db.select().from(supporterStories)

/** A person has a page when he is in a squad. */
const addSquadRow = (personId: number, name: string) =>
  database.db.insert(players).values({ personId, searchTerm: name, season: '2026/27', sourceName: name })

describe('a story of a fan', () => {
  it('waits for the editors, and is listed with its match and the address of its form', async () => {
    expect(await send('Wat een middag.')).toBe('saved')

    const [story] = await listStories(database.db, fan)

    expect(story).toMatchObject({ status: 'waiting', submittedAt: now, text: 'Wat een middag.' })
    expect(story?.path).toBe('/fans/fan-e-tribune/wedstrijden/2026-27/2026-11-01-fc-twente')
    expect(await findOwnStory(database.db, fan, '2026/27', '2026-11-01-fc-twente')).toMatchObject({
      text: 'Wat een middag.',
    })
    expect(await findOwnStory(database.db, fan, '2026/27', '2026-11-02-fc-twente')).toBeUndefined()
  })

  it('is one for a match, also when the form is sent twice at once, and counts once', async () => {
    const results = await Promise.all([send('Twee keer.'), send('Twee keer.')])

    expect(results).toEqual(['saved', 'saved'])
    expect(await stories()).toHaveLength(1)
    expect((await database.db.select().from(supporters))[0]?.storySends).toBe(1)
  })

  it('stays as it is when a second form for a new story has another text', async () => {
    await send('De eerste.')

    expect(await send('De tweede.')).toBe('exists')
    expect((await stories()).map((story) => story.text)).toEqual(['De eerste.'])
  })

  it('waits again after a change, and not after saving the same text', async () => {
    await send('Voor.')
    await database.db.update(supporterStories).set({ status: 'approved' })

    expect(await send('Voor.', 0, now, 'change')).toBe('unchanged')
    expect((await stories())[0]?.status).toBe('approved')
    expect(await send('Na.', 0, now, 'change')).toBe('saved')
    expect((await stories())[0]).toMatchObject({ status: 'waiting', text: 'Na.' })
  })

  it('can be sent or changed 10 times a day in Dutch time, also after deleting', async () => {
    for (let match = 0; match < 9; match++) {
      expect(await send('Nog een.', match)).toBe('saved')
    }

    expect(await isAtLimit(database.db, fan, now)).toBe(false)
    expect(await send('Anders.', 0, now, 'change')).toBe('saved')
    expect(await isAtLimit(database.db, fan, now)).toBe(true)
    expect(await send('Elf.', 9)).toBe('limited')
    await deleteStory(database.db, fan, { matchId: matchIds[1]! })
    expect(await send('Elf.', 1)).toBe('limited')
    // Half an hour before midnight in UTC is the next day in the Netherlands.
    expect(await send('Elf.', 9, new Date('2026-12-20T23:30:00Z'))).toBe('saved')
  })

  it('cannot be sent or changed by a blocked account, which can delete it', async () => {
    await send('Voor de blokkade.')
    await database.db.update(supporters).set({ disabledAt: now }).where(eq(supporters.id, fan))

    expect(await send('Nieuw.', 1)).toBe('blocked')
    expect(await send('Anders.', 0, now, 'change')).toBe('blocked')
    await deleteStory(database.db, fan, { matchId: matchIds[0]! })
    expect(await stories()).toEqual([])
  })

  it('goes with the account and with the match', async () => {
    await send('Een.')
    await send('Twee.', 1)
    await database.db.delete(matches).where(eq(matches.id, matchIds[1]!))

    expect(await stories()).toHaveLength(1)
    await closeAccount(database.db, fan, now)
    expect(await stories()).toEqual([])
  })
})

describe('findStoryMatch', () => {
  const match = (status: 'played' | 'postponed' | 'result_unknown' | 'scheduled', kickoffAt: Date) => ({
    match: { id: 1, kickoffAt, matchDate: kickoffAt.toISOString().slice(0, 10), status },
  })
  const before = new Date('2026-12-19T14:30:00Z')
  const after = new Date('2026-12-21T14:30:00Z')

  beforeEach(() => {
    vi.mocked(getPublicReport).mockResolvedValue(undefined)
    vi.mocked(getUnknownResultMatch).mockResolvedValue(undefined)
    vi.mocked(getPreviewMatch).mockResolvedValue(undefined)
  })

  it.each([
    [getPublicReport, 'played', before],
    [getUnknownResultMatch, 'result_unknown', before],
    [getPreviewMatch, 'scheduled', before],
  ] as const)('gives a match with a page that has begun (%#)', async (reader, status, kickoffAt) => {
    vi.mocked(reader).mockResolvedValue(match(status, kickoffAt) as never)

    expect(await findStoryMatch('2026/27', 'slug', now)).toMatchObject({ id: 1 })
  })

  it.each([
    ['scheduled', after],
    ['postponed', before],
  ] as const)('gives no %s match that has not begun', async (status, kickoffAt) => {
    vi.mocked(getPreviewMatch).mockResolvedValue(match(status, kickoffAt) as never)

    expect(await findStoryMatch('2026/27', 'slug', now)).toBeUndefined()
  })

  it('gives nothing for a match without a page', async () => {
    expect(await findStoryMatch('2026/27', 'slug', now)).toBeUndefined()
  })
})

describe('the stories the public pages show at a match (#2232)', () => {
  /** An approved story of a made-up fan at the first match, unless `values` says another. */
  const add = async (name: string, values: Partial<typeof supporterStories.$inferInsert> = {}) => {
    const [account] = await database.db
      .insert(supporters)
      .values({ email: `${name}@example.test`, screenName: name, screenNameKey: name.toLowerCase() })

    await database.db.insert(supporterStories).values({
      matchId: matchIds[0]!,
      status: 'approved',
      submittedAt: now,
      supporterId: account.insertId,
      text: `Het verhaal van ${name}.`,
      ...values,
    })

    return account.insertId
  }

  const shown = async () =>
    (await listPublicStories(database.db, { matchId: matchIds[0]! })).map((story) => story.screenName)

  it('has the newest first, and the last one added first of two of the same moment', async () => {
    await add('Oud', { submittedAt: new Date('2026-12-18T10:00:00Z') })
    await add('Nieuw', { submittedAt: new Date('2026-12-20T10:00:00Z') })
    await add('Midden', { submittedAt: new Date('2026-12-19T10:00:00Z') })
    await add('Gelijk', { submittedAt: new Date('2026-12-19T10:00:00Z') })

    expect(await shown()).toEqual(['Nieuw', 'Gelijk', 'Midden', 'Oud'])
  })

  it('leaves out a story that waits, one that was refused and one at another match', async () => {
    await add('Goed')
    await add('Wacht', { status: 'waiting' })
    await add('Afgewezen', { status: 'rejected' })
    await add('Elders', { matchId: matchIds[1]! })

    expect(await shown()).toEqual(['Goed'])
  })

  it('leaves out the story of a blocked account, until the block is gone', async () => {
    await add('Goed')
    const blocked = await add('Geblokkeerd')
    const block = (disabledAt: Date | null) =>
      database.db.update(supporters).set({ disabledAt }).where(eq(supporters.id, blocked))

    await block(now)
    expect(await shown()).toEqual(['Goed'])

    await block(null)
    expect(await shown()).toEqual(['Geblokkeerd', 'Goed'])
  })
})

describe('a story of a fan at a player (#2233)', () => {
  let personId: number
  const path = '/fans/fan-e-tribune/spelers/jan-de-vries'
  const sendToPlayer = (text: string, mode: 'change' | 'create' = 'create') =>
    saveStory(database.db, { mode, now, personId, supporterId: fan, text })

  beforeEach(async () => {
    await database.db.delete(players)
    await database.db.delete(persons)
    const [person] = await database.db.insert(persons).values({ name: 'Jan de Vries', slug: 'jan-de-vries' })

    personId = person.insertId
    await addSquadRow(personId, 'Jan de Vries')
  })

  it('is one for each player, beside the stories at matches', async () => {
    expect(await send('Bij de wedstrijd')).toBe('saved')
    expect(await sendToPlayer('Bij de speler')).toBe('saved')
    expect(await sendToPlayer('Nog een')).toBe('exists')
    expect(await sendToPlayer('Anders', 'change')).toBe('saved')

    const own = await findOwnPlayerStory(database.db, fan, 'jan-de-vries')

    expect(own).toMatchObject({
      path,
      subject: { kind: 'player', name: 'Jan de Vries', personId, publicPath: '/spelers/jan-de-vries' },
      text: 'Anders',
    })
    expect(await listStories(database.db, fan)).toHaveLength(2)
  })

  it('shows on the public pages of that player only when approved, and goes when deleted', async () => {
    await sendToPlayer('Wacht nog')
    await send('Bij de wedstrijd')

    expect(await listPublicStories(database.db, { personId })).toEqual([])

    await database.db.update(supporterStories).set({ status: 'approved' })

    expect((await listPublicStories(database.db, { personId })).map((story) => story.text)).toEqual(['Wacht nog'])

    await deleteStory(database.db, fan, { personId })

    expect((await listStories(database.db, fan)).map((story) => story.text)).toEqual(['Bij de wedstrijd'])
  })
})

describe('the stories of Fan ’e tribune as a whole (#2275)', () => {
  const add = async (name: string, values: Partial<typeof supporterStories.$inferInsert>) => {
    const [account] = await database.db
      .insert(supporters)
      .values({ email: `${name}@example.test`, screenName: name, screenNameKey: name.toLowerCase() })

    await database.db.insert(supporterStories).values({
      matchId: matchIds[0]!,
      status: 'approved',
      submittedAt: now,
      supporterId: account.insertId,
      text: `Het verhaal van ${name}.`,
      ...values,
    })

    return account.insertId
  }

  it('lists the newest approved stories of every match, with what they are about', async () => {
    await add('Oud', { matchId: matchIds[0]!, submittedAt: new Date('2026-12-18T10:00:00Z') })
    await add('Nieuw', { matchId: matchIds[1]!, submittedAt: new Date('2026-12-20T10:00:00Z') })
    await add('Wacht', { status: 'waiting' })
    const blocked = await add('Geblokkeerd', {})

    await database.db.update(supporters).set({ disabledAt: now }).where(eq(supporters.id, blocked))

    const latest = await listLatestStories(database.db, 3)

    expect(latest.map((story) => story.screenName)).toEqual(['Nieuw', 'Oud'])
    expect(latest[0]?.subject).toMatchObject({ kind: 'match', publicPath: '/wedstrijden/2026-27/2026-11-02-fc-twente' })
    expect(await listLatestStories(database.db, 1)).toHaveLength(1)
  })

  it('counts the approved stories and the matches and players they are about', async () => {
    const [person] = await database.db.insert(persons).values({ name: 'Dylan Vente', slug: 'dylan-vente' })

    await addSquadRow(person.insertId, 'Dylan Vente')
    await add('Een', { matchId: matchIds[0]! })
    await add('Twee', { matchId: matchIds[0]! })
    await add('Drie', { matchId: matchIds[1]! })
    await add('Vier', { matchId: null, personId: person.insertId })
    await add('Wacht', { status: 'waiting' })

    expect(await storyFigures(database.db)).toEqual({ matches: 2, players: 1, stories: 4 })
  })

  it('finds the form of the newest played match that has a page', async () => {
    vi.mocked(getPublicReport).mockImplementation((_season, slug) =>
      Promise.resolve(
        slug === '2026-11-11-fc-twente'
          ? ({
              match: { id: 1, kickoffAt: new Date('2026-11-11T14:30:00Z'), matchDate: '2026-11-11', status: 'played' },
            } as never)
          : undefined,
      ),
    )
    vi.mocked(getUnknownResultMatch).mockResolvedValue(undefined)
    vi.mocked(getPreviewMatch).mockResolvedValue(undefined)

    expect(await latestStoryMatchPath(database.db, now)).toBe(
      '/fans/fan-e-tribune/wedstrijden/2026-27/2026-11-11-fc-twente',
    )

    vi.mocked(getPublicReport).mockResolvedValue(undefined)

    expect(await latestStoryMatchPath(database.db, now)).toBeUndefined()
  })
})
