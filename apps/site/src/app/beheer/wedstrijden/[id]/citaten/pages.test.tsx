import type { TestDatabase } from '@fansite/db/test-database'

import { withClubs } from '@fansite/db/clubs'
import { adminUsers, matches, matchQuotes } from '@fansite/db/schema'
import { createTestDatabase } from '@fansite/db/test-database'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { createAccount } from '#src/beheer/accounts'
import { addQuote, setForumThread } from '#src/beheer/match-quotes'
import { fullQuotesMessage } from '#src/beheer/quote-fields'

import QuotesPage, { metadata } from './page'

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
}))

let database: TestDatabase
let userId: number
let matchId: number

beforeAll(async () => {
  database = await createTestDatabase()
})

afterAll(async () => {
  await database?.drop()
})

const thread = 'https://forum.heerenveen.org/discussion/7/verzonnen-draad'
const quote = (number: number, text = `Een verzonnen citaat ${number}.`) => ({
  screenName: `Verzonnen lid ${number}`,
  text,
  url: `${thread}/p${number}`,
})

beforeEach(async () => {
  requireRole.mockReset()
  await database.pool.query('DELETE FROM audit_log')
  await database.pool.query('DELETE FROM matches')
  await database.db.delete(adminUsers)
  await createAccount(database.db, 'sanne@example.org', 'editor', '')
  userId = (await database.db.select().from(adminUsers))[0]?.id ?? 0
  requireRole.mockResolvedValue({ email: 'sanne@example.org', role: 'editor', userId })

  const [values] = await withClubs(database.db, [
    {
      competition: 'Eredivisie',
      home: false,
      kickoffAt: new Date('2026-10-31T17:45:00Z'),
      matchDate: '2026-10-31',
      opponent: 'N.E.C.',
      round: 'Speelronde 11',
      season: '2026/27',
      status: 'scheduled',
    },
  ])
  const [inserted] = await database.db.insert(matches).values(values!).$returningId()

  matchId = inserted?.id ?? 0
})

const page = async (id: number | string, searchParams: Record<string, string> = {}) =>
  renderToStaticMarkup(
    await QuotesPage({ params: Promise.resolve({ id: String(id) }), searchParams: Promise.resolve(searchParams) }),
  )
const headings = (html: string, level: number) =>
  [...html.matchAll(new RegExp(`<h${level}[^>]*>(.*?)</h${level}>`, 'g'))].map(([, text]) => text)

describe('the screen of the quotes of forum members', () => {
  it('tells search engines to stay away, and is for the editor and not for the author', async () => {
    expect(metadata.robots).toEqual({ follow: false, index: false })

    requireRole.mockImplementation((...roles: string[]) =>
      roles.includes('author') ? Promise.resolve({}) : Promise.reject(new Error('not found')),
    )

    await expect(page(matchId)).rejects.toThrow('not found')
    expect(requireRole).toHaveBeenCalledWith('owner', 'editor')
  })

  it('is "not found" for a match that does not exist or is no number', async () => {
    await expect(page(matchId + 1000)).rejects.toThrow('not found')
    await expect(page('x')).rejects.toThrow('not found')
  })

  it('opens on a match without quotes with the link to the thread, the empty list and the form that adds one', async () => {
    const html = await page(matchId)

    expect(headings(html, 1)).toEqual(['Citaten van het forum: N.E.C. - sc Heerenveen'])
    expect(headings(html, 2)).toEqual(['Draad op het forum', 'Citaten (0 van 3)', 'Voeg een citaat toe'])
    expect(html).toContain(
      'De redactie voert pas citaten in zodra de forumregels zeggen dat berichten op de site mogen worden geciteerd.',
    )
    expect(html).toContain(`href="/beheer/wedstrijden/${matchId}"`)
    expect(html).toContain('Er zijn nog geen citaten.')
    expect(html).toContain('Link naar de draad op het forum')
    expect(html).toContain(
      'Het citaat staat er zoals het is geschreven. Laat je een stuk weg, zet dan […] op die plek.',
    )
    expect(html).toContain('Schermnaam van het lid')
    expect(html).toContain('Link naar het bericht')
    expect(html).not.toContain('Haal weg')
    expect(html).toContain('id="citaat-toevoegen"')
  })

  it('shows the link to the thread that is stored in its field', async () => {
    await setForumThread(database.db, userId, matchId, thread)

    expect(await page(matchId)).toContain(`value="${thread}"`)
  })

  it('lists the quotes with the text, the screen name, the link to the post and a button that names the quote', async () => {
    await addQuote(database.db, userId, matchId, quote(1))
    await addQuote(
      database.db,
      userId,
      matchId,
      quote(2, 'Een veel langer verzonnen citaat dat over meer dan veertig tekens gaat.'),
    )

    const html = await page(matchId)

    expect(headings(html, 2)).toContain('Citaten (2 van 3)')
    expect(html).toContain('Een verzonnen citaat 1.')
    expect(html).toContain('Verzonnen lid 1')
    expect(html).toContain(`href="${thread}/p1"`)
    expect([...html.matchAll(/aria-label="(Haal weg[^"]*)"/g)].map(([, name]) => name)).toEqual([
      'Haal weg: citaat van Verzonnen lid 1, Een verzonnen citaat 1.',
      'Haal weg: citaat van Verzonnen lid 2, Een veel langer verzonnen citaat dat…',
    ])
    expect(html.match(/name="haal-weg"/g)).toHaveLength(2)
    // The form that adds a quote is still there.
    expect(html).toContain('id="citaat-toevoegen"')
  })

  it('shows the quotes as text and escapes them, with no markup and no script of the editor', async () => {
    await addQuote(database.db, userId, matchId, quote(1, '<script>alert("x")</script> <img src=x onerror=alert(1)>'))
    await addQuote(database.db, userId, matchId, { ...quote(2), screenName: '<b>Lid</b>' })

    const html = await page(matchId)

    expect(html).not.toContain('<script>alert')
    expect(html).not.toContain('<img src=x')
    expect(html).not.toContain('<b>Lid</b>')
    expect(html).toContain('&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;')
    expect(html).toContain('&lt;b&gt;Lid&lt;/b&gt;')
  })

  it('says there are three quotes and takes the form away, so a fourth is not offered', async () => {
    for (const number of [1, 2, 3]) {
      await addQuote(database.db, userId, matchId, quote(number))
    }

    const html = await page(matchId)

    expect(html).toContain(fullQuotesMessage)
    expect(html).not.toContain('id="citaat-toevoegen"')
    expect(html).not.toContain('name="citaat"')
    expect(headings(html, 2)).toContain('Citaten (3 van 3)')
  })

  it.each([
    ['toegevoegd', 'Citaat toegevoegd.'],
    ['weggehaald', 'Citaat weggehaald.'],
    ['al-weg', 'Niets weggehaald.'],
    ['draad-opgeslagen', 'Link bewaard.'],
    ['draad-gewist', 'Link weggehaald.'],
    ['draad-ongewijzigd', 'Niets veranderd.'],
  ])('tells what the last action did for %s', async (word, title) => {
    expect(await page(matchId, { gedaan: word })).toContain(title)
  })

  it('shows no notice for a word it does not know', async () => {
    const html = await page(matchId, { gedaan: '<script>' })

    expect(html).not.toContain('role="status"')
    expect(html).not.toContain('&lt;script&gt;')
  })

  it('holds no quote of another match', async () => {
    const [other] = await withClubs(database.db, [
      {
        competition: 'Eredivisie',
        home: true,
        kickoffAt: new Date('2026-11-07T17:45:00Z'),
        matchDate: '2026-11-07',
        opponent: 'FC Twente',
        round: 'Speelronde 12',
        season: '2026/27',
        status: 'scheduled',
      },
    ])
    const [inserted] = await database.db.insert(matches).values(other!).$returningId()

    await addQuote(database.db, userId, inserted!.id, quote(9))

    expect(await page(matchId)).not.toContain('Verzonnen lid 9')
    expect(await database.db.select().from(matchQuotes)).toHaveLength(1)
  })
})
