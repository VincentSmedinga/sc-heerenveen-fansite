import type { TestDatabase } from '@fansite/db/test-database'

import { adminUsers, auditLog, clubs, matches, persons, supporters, supporterStories } from '@fansite/db/schema'
import { createTestDatabase } from '@fansite/db/test-database'
import { eq } from 'drizzle-orm'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { createAccount } from '#src/beheer/accounts'
import { decideStory, listFanStories, storyVersion } from '#src/beheer/fan-stories'

import { deletePlayerStoryAction, savePlayerStoryAction } from '../app/fans/fan-e-tribune/spelers/[speler]/actions'
import { deleteStoryAction, saveStoryAction } from '../app/fans/fan-e-tribune/wedstrijden/[seizoen]/[wedstrijd]/actions'
import { readPlayerPage } from '../player-page'
import { getPublicReport } from '../report-data'
import { readStories } from '../stories-read'
import { listLatestStories, listStories } from './stories'

// The whole road of a story of Fan ’e tribune (#2275), on a real database: the fan sends it
// with the real action, it waits, an editor decides with the real decision, and the readers
// of the public pages show it or not. The other tests check each step alone, and the page
// tests mock the data; this one checks that the steps fit.

const { requireSupporter } = vi.hoisted(() => ({ requireSupporter: vi.fn() }))

vi.mock('#src/database', () => ({ getDatabase: () => database }))
vi.mock('../database', () => ({ getDatabase: () => database }))
vi.mock('./require-supporter', () => ({ requireSupporter }))
vi.mock('#src/fans/require-supporter', () => ({ requireSupporter }))
vi.mock('../report-data', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getPreviewMatch: vi.fn(),
  getPublicReport: vi.fn(),
  getUnknownResultMatch: vi.fn(),
}))
vi.mock('../player-page', () => ({ readPlayerPage: vi.fn() }))
vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND')
  },
  redirect: (url: string) => {
    throw new Error(`redirect ${url}`)
  },
}))

const season = '2026-27'
const slug = '2026-11-01-fc-twente'
const pagePath = `/fans/fan-e-tribune/wedstrijden/${season}/${slug}`

let database: TestDatabase
let editor = 0
let fan = 0
let matchId = 0

beforeAll(async () => {
  database = await createTestDatabase()
})

afterAll(async () => {
  await database?.drop()
})

beforeEach(async () => {
  vi.spyOn(console, 'info').mockImplementation(() => undefined)
  await database.pool.query('DELETE FROM audit_log')
  await database.db.delete(supporters)
  await database.db.delete(matches)
  await database.db.delete(clubs)
  await database.db.delete(persons)
  await database.db.delete(adminUsers)
  await createAccount(database.db, 'redacteur@example.test', 'editor', 'Ruben')
  editor = (await database.db.select().from(adminUsers))[0]!.id

  const [club] = await database.db.insert(clubs).values({ name: 'FC Twente', slug: 'fc-twente' })
  const [match] = await database.db.insert(matches).values({
    clubId: club.insertId,
    competition: 'Eredivisie',
    goalsAgainst: 1,
    goalsFor: 2,
    home: true,
    kickoffAt: new Date('2026-11-01T14:30:00Z'),
    matchDate: '2026-11-01',
    opponent: 'FC Twente',
    round: 'Speelronde 12',
    season: '2026/27',
    status: 'played',
  })
  const [account] = await database.db
    .insert(supporters)
    .values({ email: 'fan@example.test', screenName: 'Testfan', screenNameKey: 'testfan' })

  matchId = match.insertId
  fan = account.insertId
  requireSupporter.mockReset().mockResolvedValue({ supporterId: fan })
  vi.mocked(getPublicReport)
    .mockReset()
    .mockResolvedValue({
      match: { id: matchId, kickoffAt: new Date('2026-11-01T14:30:00Z'), status: 'played' },
    } as never)
})

/** What a form action does: it returns a state, or redirects, which the mock throws. */
async function outcome(run: () => Promise<unknown>) {
  try {
    return { state: await run() }
  } catch (error) {
    return { thrown: error instanceof Error ? error.message : String(error) }
  }
}

const sendAtMatch = (text: string, mode: 'change' | 'create' = 'create') => {
  const data = new FormData()

  data.set('verhaal', text)

  return outcome(() => saveStoryAction(season, slug, mode, {}, data))
}

const idOfStory = async () => (await database.db.select().from(supporterStories))[0]!.id
const publicTexts = async () => ((await readStories({ matchId })) ?? []).map((story) => story.text)

/** What the editor sees for the story, as the screen sends it back with a decision. */
async function decide(decision: 'approve' | 'reject' | 'remove', seen: 'approved' | 'rejected' | 'waiting') {
  const [story] = await database.db.select().from(supporterStories)

  return decideStory(database.db, editor, {
    decision,
    id: story!.id,
    seen,
    version: storyVersion(story!.text),
  })
}

describe('the road of a story of a fan', () => {
  it('goes from the form of the fan, through the queue, to the public pages, and off again', async () => {
    // The fan sends it: it waits, the fan sees it, nobody else does.
    expect(await sendAtMatch('Wat een middag.')).toEqual({ thrown: `redirect ${pagePath}?melding=ingestuurd` })
    expect((await listStories(database.db, fan)).map(({ status, text }) => ({ status, text }))).toEqual([
      { status: 'waiting', text: 'Wat een middag.' },
    ])
    expect(await publicTexts()).toEqual([])
    expect(await listLatestStories(database.db, 10)).toEqual([])
    expect((await listFanStories(database.db, 'wachtend')).map((story) => story.text)).toEqual(['Wat een middag.'])

    // The editor approves it: the public readers show it with the screen name, at once.
    expect(await decide('approve', 'waiting')).toEqual({ answer: 'done' })
    expect(await publicTexts()).toEqual(['Wat een middag.'])
    expect((await readStories({ matchId }))?.[0]).toMatchObject({ screenName: 'Testfan' })
    expect((await listLatestStories(database.db, 10)).map((story) => story.text)).toEqual(['Wat een middag.'])
    expect(await listFanStories(database.db, 'wachtend')).toEqual([])

    // The fan changes it: it leaves the public pages until an editor approves the new text.
    expect(await sendAtMatch('Een betere tekst.', 'change')).toEqual({
      thrown: `redirect ${pagePath}?melding=ingestuurd`,
    })
    expect(await publicTexts()).toEqual([])
    expect((await listFanStories(database.db, 'wachtend')).map((story) => story.text)).toEqual(['Een betere tekst.'])
    expect(await decide('approve', 'waiting')).toEqual({ answer: 'done' })
    expect(await publicTexts()).toEqual(['Een betere tekst.'])

    // The editor takes it off the site, and the fan still has it.
    expect(await decide('remove', 'approved')).toEqual({ answer: 'done' })
    expect(await publicTexts()).toEqual([])
    expect((await listStories(database.db, fan)).map((story) => story.status)).toEqual(['rejected'])

    // The editor changes their mind, and the fan withdraws it: it is gone everywhere.
    expect(await decide('approve', 'rejected')).toEqual({ answer: 'done' })
    expect(await publicTexts()).toEqual(['Een betere tekst.'])
    expect(await outcome(() => deleteStoryAction(season, slug))).toEqual({
      thrown: `redirect ${pagePath}?melding=verwijderd`,
    })
    expect(await publicTexts()).toEqual([])
    expect(await database.db.select().from(supporterStories)).toEqual([])
  })

  it('keeps a refused story off the public pages, and logs each decision without text or name', async () => {
    await sendAtMatch('Niet netjes.')

    expect(await decide('reject', 'waiting')).toEqual({ answer: 'done' })
    expect(await publicTexts()).toEqual([])
    expect((await listFanStories(database.db, 'niet-geplaatst')).map((story) => story.text)).toEqual(['Niet netjes.'])

    const lines = await database.db.select().from(auditLog)

    expect(lines).toEqual([
      expect.objectContaining({ action: 'story.reject', detail: null, itemId: await idOfStory(), userId: editor }),
    ])
    expect(JSON.stringify(lines)).not.toContain('Niet netjes')
    expect(JSON.stringify(lines)).not.toContain('Testfan')
  })

  it('does not let an editor approve a text that the fan changed after the editor opened the screen', async () => {
    await sendAtMatch('De eerste tekst.')

    const [seen] = await database.db.select().from(supporterStories)

    await sendAtMatch('De tweede tekst.', 'change')

    expect(
      await decideStory(database.db, editor, {
        decision: 'approve',
        id: seen!.id,
        seen: 'waiting',
        version: storyVersion('De eerste tekst.'),
      }),
    ).toEqual({ answer: 'changed', status: 'waiting' })
    expect(await publicTexts()).toEqual([])
  })

  it('takes the story of a blocked account off the public pages and out of the queue, and brings it back with the unblock', async () => {
    await sendAtMatch('Voor de blokkade.')
    await decide('approve', 'waiting')
    await database.db.update(supporters).set({ disabledAt: new Date() }).where(eq(supporters.id, fan))
    expect(await publicTexts()).toEqual([])
    expect(await listLatestStories(database.db, 10)).toEqual([])

    // A blocked fan cannot send another story: the action sends them to the page that says so.
    expect(await sendAtMatch('Nog een.', 'change')).toEqual({ thrown: `redirect ${pagePath}` })
    expect((await database.db.select().from(supporterStories))[0]?.text).toBe('Voor de blokkade.')

    await database.db.update(supporters).set({ disabledAt: null }).where(eq(supporters.id, fan))
    expect(await publicTexts()).toEqual(['Voor de blokkade.'])
  })

  it('keeps a waiting story of a blocked account out of the queue, and puts it back with the unblock', async () => {
    await sendAtMatch('Ik wacht nog.')
    await database.db.update(supporters).set({ disabledAt: new Date() }).where(eq(supporters.id, fan))
    expect(await listFanStories(database.db, 'wachtend')).toEqual([])

    await database.db.update(supporters).set({ disabledAt: null }).where(eq(supporters.id, fan))
    expect((await listFanStories(database.db, 'wachtend')).map((story) => story.text)).toEqual(['Ik wacht nog.'])
  })

  it('does not let a blocked account send a new story', async () => {
    await database.db.update(supporters).set({ disabledAt: new Date() }).where(eq(supporters.id, fan))

    expect(await sendAtMatch('Een nieuw verhaal.')).toEqual({ thrown: `redirect ${pagePath}` })
    expect(await database.db.select().from(supporterStories)).toEqual([])
  })

  it('refuses text that is empty or too long, with the text kept in the form, and stores nothing', async () => {
    expect(await sendAtMatch('   ')).toMatchObject({ state: { error: expect.any(String) } })
    expect(await sendAtMatch('a'.repeat(400))).toMatchObject({
      state: { error: expect.any(String), value: 'a'.repeat(400) },
    })
    expect(await database.db.select().from(supporterStories)).toEqual([])
  })

  it('writes nothing for a match that has no page', async () => {
    vi.mocked(getPublicReport).mockResolvedValue(undefined)

    expect(await sendAtMatch('Waar is de pagina?')).toEqual({ thrown: 'NEXT_NOT_FOUND' })
    expect(await database.db.select().from(supporterStories)).toEqual([])
  })

  it('takes a story at a player the same road with the real actions of the fan, and keeps it off a match', async () => {
    const [person] = await database.db.insert(persons).values({ name: 'Jan de Vries', slug: 'jan-de-vries' })
    const personId = person.insertId
    const playerPath = '/fans/fan-e-tribune/spelers/jan-de-vries'
    const data = new FormData()

    data.set('verhaal', 'Een held.')
    vi.mocked(readPlayerPage)
      .mockReset()
      .mockResolvedValue({ kind: 'found', page: { personId, slug: 'jan-de-vries' } } as never)

    const playerTexts = async () => ((await readStories({ personId })) ?? []).map((story) => story.text)

    expect(await outcome(() => savePlayerStoryAction('jan-de-vries', 'create', {}, data))).toEqual({
      thrown: `redirect ${playerPath}?melding=ingestuurd`,
    })
    expect((await listStories(database.db, fan)).map((story) => story.status)).toEqual(['waiting'])
    expect(await playerTexts()).toEqual([])
    expect(await decide('approve', 'waiting')).toEqual({ answer: 'done' })
    expect(await playerTexts()).toEqual(['Een held.'])
    expect(await publicTexts()).toEqual([])

    expect(await outcome(() => deletePlayerStoryAction('jan-de-vries'))).toEqual({
      thrown: `redirect ${playerPath}?melding=verwijderd`,
    })
    expect(await playerTexts()).toEqual([])
    expect(await database.db.select().from(supporterStories)).toEqual([])
  })
})
