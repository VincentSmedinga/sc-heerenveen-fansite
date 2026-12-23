import type { TestDatabase } from '@fansite/db/test-database'

import {
  adminUsers,
  auditLog,
  clubs,
  matches,
  persons,
  players,
  supporters,
  supporterStories,
} from '@fansite/db/schema'
import { createTestDatabase } from '@fansite/db/test-database'
import { eq } from 'drizzle-orm'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { createAccount } from '#src/beheer/accounts'
import { countFanStories, decideStory, listFanStories, storyVersion } from '#src/beheer/fan-stories'

import SupporterPage from '../supporters/[id]/page'
import { approveStory, rejectStory, removeStory } from './actions'
import TribunePage from './page'

const { requireRole } = vi.hoisted(() => ({ requireRole: vi.fn() }))

vi.mock('#src/database', () => ({ getDatabase: () => database }))
vi.mock('#src/beheer/require-role', () => ({ requireRole }))
vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('not found')
  },
  redirect: (url: string) => {
    throw new Error(`redirect to ${url}`)
  },
  useRouter: () => ({ push: () => undefined }),
}))

let database: TestDatabase
let editor = 0
let fan = 0
let other = 0
let older = 0
let newer = 0

beforeAll(async () => {
  database = await createTestDatabase()
})

afterAll(async () => {
  await database?.drop()
})

beforeEach(async () => {
  requireRole.mockReset()
  await database.pool.query('DELETE FROM audit_log')
  await database.db.delete(supporters)
  await database.db.delete(matches)
  await database.db.delete(clubs)
  await database.db.delete(players)
  await database.db.delete(adminUsers)
  await createAccount(database.db, 'redacteur@example.test', 'editor', 'Ruben')
  editor = (await database.db.select().from(adminUsers))[0]!.id
  requireRole.mockResolvedValue({ email: '', firstName: 'Ruben', role: 'editor', userId: editor })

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
  const account = async (screenName: string) =>
    (
      await database.db
        .insert(supporters)
        .values({ email: `${screenName}@example.test`, screenName, screenNameKey: screenName.toLowerCase() })
    )[0].insertId
  const story = async (supporterId: number, text: string, submittedAt: string) =>
    (
      await database.db
        .insert(supporterStories)
        .values({ matchId: match.insertId, submittedAt: new Date(submittedAt), supporterId, text })
    )[0].insertId

  fan = await account('Testfan')
  other = await account('Ander')
  newer = await story(fan, 'Wat <b>een</b> middag.', '2026-11-02T10:00:00Z')
  older = await story(other, 'De tweede helft was beter.', '2026-11-01T18:00:00Z')
})

const page = async (searchParams: Record<string, string> = {}) =>
  renderToStaticMarkup(await TribunePage({ searchParams: Promise.resolve(searchParams) }))
const version = async (id: number) =>
  storyVersion((await database.db.select().from(supporterStories).where(eq(supporterStories.id, id)))[0]!.text)
const statusOf = async (id: number) =>
  (await database.db.select().from(supporterStories).where(eq(supporterStories.id, id)))[0]?.status
const log = () => database.db.select().from(auditLog)
const block = (id: number) =>
  database.db.update(supporters).set({ disabledAt: new Date() }).where(eq(supporters.id, id))

describe('the screen of the stories of fans', () => {
  it('is for the owner and an editor only', async () => {
    requireRole.mockRejectedValue(new Error('not found'))

    await expect(page()).rejects.toThrow('not found')
    await expect(approveStory('wachtend', newer, 'x')).rejects.toThrow('not found')
    await expect(rejectStory('wachtend', newer, 'x')).rejects.toThrow('not found')
    await expect(removeStory('wachtend', newer, 'x')).rejects.toThrow('not found')
    expect(requireRole.mock.calls).toEqual(Array.from({ length: 4 }, () => ['owner', 'editor']))
  })

  it('shows what waits, the oldest first, with the counts and buttons that name the fan and the match', async () => {
    const html = await page()

    expect(html).toContain('Wachtend (2)')
    expect(html).toContain('Op de site (0)')
    expect(html).toContain('Niet geplaatst (0)')
    expect(html.indexOf('Wachtend (2)')).toBeLessThan(html.indexOf('Op de site (0)'))
    expect(html.indexOf('Op de site (0)')).toBeLessThan(html.indexOf('Niet geplaatst (0)'))
    expect(html.indexOf('De tweede helft')).toBeLessThan(html.indexOf('Wat &lt;b&gt;een'))
    expect(html).toContain('href="/wedstrijden/2026-27/2026-11-01-fc-twente"')
    expect(html).toMatch(/Goedkeuren<span class="[^"]*hf-visually-hidden[^"]*">, Testfan bij sc Heerenveen – FC Twente/)
    expect(html).toMatch(/Afwijzen<span class="[^"]*hf-visually-hidden[^"]*">, Ander bij sc Heerenveen – FC Twente/)
    expect(html).not.toContain('<textarea')
  })

  it('approves a story, logs it without its text or name, and says who did it and when', async () => {
    await expect(approveStory('wachtend', newer, await version(newer))).rejects.toThrow(
      `redirect to /beheer/tribune?melding=goedgekeurd&verhaal=${newer}`,
    )

    expect(await statusOf(newer)).toBe('approved')
    expect(await log()).toEqual([
      expect.objectContaining({ action: 'story.approve', detail: null, itemId: newer, reason: null, userId: editor }),
    ])
    expect(await page({ melding: 'goedgekeurd', verhaal: String(newer) })).toContain(
      'Goedgekeurd. Staat binnen vijf minuten op de site.',
    )

    const approved = await page({ toon: 'op-de-site' })

    expect(approved).toContain('door Ruben.')
    expect(approved).toContain('Goedgekeurd op ')
    expect(approved).toContain('Van de site halen')
  })

  it('refuses a story and can still approve it, and takes an approved one off the site', async () => {
    await expect(rejectStory('wachtend', newer, await version(newer))).rejects.toThrow('melding=afgewezen')
    expect(await page({ toon: 'niet-geplaatst' })).toContain('Afgewezen op ')
    await expect(approveStory('niet-geplaatst', newer, await version(newer))).rejects.toThrow(
      'redirect to /beheer/tribune?toon=niet-geplaatst&melding=goedgekeurd',
    )
    await expect(removeStory('op-de-site', newer, await version(newer))).rejects.toThrow('melding=gehaald')

    expect(await statusOf(newer)).toBe('rejected')
    expect((await log()).map((row) => row.action)).toEqual(['story.reject', 'story.approve', 'story.remove'])
    expect((await listFanStories(database.db, 'niet-geplaatst'))[0]?.decided?.by).toBe('Ruben')
  })

  it.each([
    ['op-de-site', 'approve'],
    ['niet-geplaatst', 'reject'],
  ] as const)('shows the latest decision first under %s', async (view, decision) => {
    // Decided in the order in which they are not listed by the moment they were sent.
    for (const [id, moment] of [
      [newer, '2026-11-03T10:00:00Z'],
      [older, '2026-11-03T11:00:00Z'],
    ] as const) {
      const input = { decision, id, seen: 'waiting', version: await version(id) } as const

      await decideStory(database.db, editor, input, new Date(moment))
    }

    expect((await listFanStories(database.db, view)).map((story) => story.id)).toEqual([older, newer])
  })

  it('does not approve a text the editor did not see, and says so at that story', async () => {
    const seen = await version(newer)

    await database.db.update(supporterStories).set({ text: 'Toch anders.' }).where(eq(supporterStories.id, newer))

    await expect(approveStory('wachtend', newer, seen)).rejects.toThrow(
      `redirect to /beheer/tribune?gewijzigd=${newer}`,
    )
    expect(await statusOf(newer)).toBe('waiting')
    expect(await log()).toEqual([])

    const html = await page({ gewijzigd: String(newer) })

    expect(html).toContain('Deze tekst is gewijzigd terwijl je keek. Lees de tekst opnieuw.')
    expect(html.indexOf('De tweede helft')).toBeLessThan(html.indexOf('Deze tekst is gewijzigd'))
  })

  it('sends a changed story that was taken off the site to the queue, where it waits now', async () => {
    const seen = await version(newer)

    await database.db.update(supporterStories).set({ text: 'Toch anders.' }).where(eq(supporterStories.id, newer))

    await expect(removeStory('op-de-site', newer, seen)).rejects.toThrow(
      `redirect to /beheer/tribune?gewijzigd=${newer}`,
    )
  })

  it('leaves what another editor decided, and does the same decision once', async () => {
    const now = await version(newer)

    await expect(approveStory('wachtend', newer, now)).rejects.toThrow('melding=goedgekeurd')
    await expect(approveStory('wachtend', newer, now)).rejects.toThrow('melding=goedgekeurd')
    await expect(rejectStory('wachtend', newer, now)).rejects.toThrow('melding=weg')
    await expect(rejectStory('wachtend', 999_999, now)).rejects.toThrow('melding=weg')

    expect(await statusOf(newer)).toBe('approved')
    expect(await log()).toHaveLength(1)
  })

  it('does not put a story on the site from a queue that another editor already emptied', async () => {
    const now = await version(newer)

    await expect(rejectStory('wachtend', newer, now)).rejects.toThrow('melding=afgewezen')
    await expect(approveStory('wachtend', newer, now)).rejects.toThrow('melding=weg')

    expect(await statusOf(newer)).toBe('rejected')
    expect(await log()).toHaveLength(1)
  })

  it('keeps the story of a blocked account out of the queue', async () => {
    await block(fan)

    expect((await countFanStories(database.db)).wachtend).toBe(1)
    expect((await listFanStories(database.db, 'wachtend')).map((story) => story.id)).toEqual([older])
    expect(await page()).not.toContain('Testfan')
    expect(
      await decideStory(database.db, editor, {
        decision: 'approve',
        id: newer,
        seen: 'waiting',
        version: await version(newer),
      }),
    ).toEqual({ answer: 'gone' })
    expect(await statusOf(newer)).toBe('waiting')
  })

  it('says that nothing waits', async () => {
    await database.db.delete(supporterStories)

    expect(await page()).toContain('Er wachten geen verhalen.')
  })

  it('shows the stories of an account on its screen under Fans', async () => {
    const html = renderToStaticMarkup(
      await SupporterPage({ params: Promise.resolve({ id: String(fan) }), searchParams: Promise.resolve({}) }),
    )

    expect(html).toContain('Fan ’e tribune')
    expect(html).toContain('Wacht op de redactie')
    expect(html).toContain('Wat &lt;b&gt;een&lt;/b&gt; middag.')
    expect(html).not.toContain('De tweede helft')
  })
})

describe('a story about a player (#2233)', () => {
  beforeEach(async () => {
    await database.db.delete(supporterStories)
    await database.db.delete(persons)
    const [person] = await database.db.insert(persons).values({ name: 'Jan de Vries', slug: 'jan-de-vries' })

    // In a squad, so he has a page.
    await database.db
      .insert(players)
      .values({ personId: person.insertId, searchTerm: 'Jan de Vries', season: '2026/27', sourceName: 'Jan de Vries' })
    await database.db.insert(supporterStories).values({
      personId: person.insertId,
      submittedAt: new Date('2026-11-02T10:00:00Z'),
      supporterId: fan,
      text: 'Top.',
    })
  })

  it('says it is about a person, names him with a link to his page and names him on the buttons', async () => {
    const html = await page()

    expect(html).toMatch(
      /<strong[^>]*>Over een persoon\.<\/strong> Let extra op privéleven, gezondheid en beschuldigingen\./,
    )
    expect(html).toContain('href="/spelers/jan-de-vries">Jan de Vries</a>')
    expect(html).toContain(', Testfan bij Jan de Vries</span>')
  })

  it('says it on the screen of the account too', async () => {
    const html = renderToStaticMarkup(
      await SupporterPage({ params: Promise.resolve({ id: String(fan) }), searchParams: Promise.resolve({}) }),
    )

    expect(html).toContain('Over een persoon.')
    expect(html).toContain('href="/spelers/jan-de-vries"')
  })

  it('says on both screens that a player without a page is not to be seen, without "Staat op de site"', async () => {
    await database.db.delete(players)
    await database.db.update(supporterStories).set({ status: 'approved' })

    const list = await page({ toon: 'op-de-site' })
    const account = renderToStaticMarkup(
      await SupporterPage({ params: Promise.resolve({ id: String(fan) }), searchParams: Promise.resolve({}) }),
    )

    for (const html of [list, account]) {
      expect(html).toContain('Deze speler heeft geen pagina op de site. Het verhaal is daarom niet te zien.')
      expect(html).not.toContain('href="/spelers/')
    }
    expect(list).toContain('Van de site halen')
    expect(account).not.toContain('Staat op de site')
  })

  it('does not promise the site when the editor approves a story about a player without a page', async () => {
    await database.db.delete(players)
    const [story] = await database.db.select().from(supporterStories)
    const id = story!.id

    await expect(approveStory('wachtend', id, storyVersion(story!.text))).rejects.toThrow(
      `redirect to /beheer/tribune?melding=goedgekeurd-zonder-pagina&verhaal=${id}`,
    )

    const html = await page({ melding: 'goedgekeurd-zonder-pagina', verhaal: String(id) })

    expect(html).toContain('Goedgekeurd. Deze speler heeft geen pagina op de site, dus het verhaal is niet te zien.')
    expect(html).not.toContain('Staat binnen vijf minuten')
  })
})
