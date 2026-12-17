import type { AdminRole } from '@fansite/db/schema'
import type { TestDatabase } from '@fansite/db/test-database'

import {
  adminUsers,
  auditLog,
  clubs,
  doubtfulMailItems,
  doubtfulMails,
  hiddenStories,
  items,
  sources,
} from '@fansite/db/schema'
import { createTestDatabase, untilOneWaits } from '@fansite/db/test-database'
import { asc, eq } from 'drizzle-orm'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { createAccount } from '#src/beheer/accounts'
import { hideItem } from '#src/beheer/items'
import { sessionCookieName } from '#src/beheer/require-role'
import { startSession } from '#src/beheer/sessions'
import { hideStory, showStory } from '#src/beheer/stories'
import { addItem, addSource } from '#src/beheer/test-items'
import { supporterKind } from '#src/fans/supporter-login'
import { formatNewsTime } from '#src/news'
import { heard, seen } from '#src/test-spoken'

import {
  submitDoubtfulApprove,
  submitDoubtfulApproveAll,
  submitDoubtfulReject,
  submitDoubtfulRejectAll,
  submitDoubtfulUndo,
} from './actions'
import DoubtfulMailPage, { metadata } from './page'

const { jar } = vi.hoisted(() => ({ jar: new Map<string, string>() }))

class Redirect extends Error {
  readonly url: string

  constructor(url: string) {
    super(`redirect to ${url}`)
    this.url = url
  }
}

vi.mock('next/headers', () => ({
  cookies: () =>
    Promise.resolve({ get: (name: string) => (jar.has(name) ? { name, value: jar.get(name) } : undefined) }),
}))
vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('not found')
  },
  redirect: (url: string) => {
    throw new Redirect(url)
  },
  useRouter: () => ({ push: () => undefined }),
}))
vi.mock('#src/database', () => ({ getDatabase: () => database }))

let database: TestDatabase
let ids: Awaited<ReturnType<typeof addSource>>
let otherSource: Awaited<ReturnType<typeof addSource>>

beforeAll(async () => {
  database = await createTestDatabase()
})

afterAll(async () => {
  await database?.drop()
})

beforeEach(async () => {
  jar.clear()
  await database.pool.query('DELETE FROM audit_log')
  await database.pool.query('DELETE FROM doubtful_mails')
  await database.pool.query('DELETE FROM sources')
  await database.db.delete(adminUsers)
  ids = await addSource(database)
  otherSource = await addSource(database, 'omroep.test')
})

async function logInAs(role: AdminRole) {
  await createAccount(database.db, `${role}@example.org`, role, '')

  const [account] = await database.db
    .select()
    .from(adminUsers)
    .where(eq(adminUsers.email, `${role}@example.org`))

  jar.set(sessionCookieName, await startSession(database.db, account!.id))

  return account!.id
}

/** A doubtful item. */
const doubtful = (key: string, overrides: Partial<typeof items.$inferInsert> = {}, source = ids) =>
  addItem(database, source, key, { relevance: 'doubtful', ...overrides })

/** A mail with these items, as the importer stores it. Returns its number. */
async function addMail(moment: string, ...itemIds: number[]) {
  const [mail] = await database.db
    .insert(doubtfulMails)
    .values({ doneAt: new Date(), moment, sentAt: new Date() })
    .$returningId()
  const mailId = mail?.id ?? 0

  for (const itemId of itemIds) {
    const [item] = await database.db.select({ title: items.title }).from(items).where(eq(items.id, itemId))

    await database.db.insert(doubtfulMailItems).values({ itemId, mailId, title: item?.title ?? '' })
  }

  return mailId
}

const itemsNow = () =>
  database.db
    .select({
      approved: items.approvedAt,
      hidden: items.hiddenAt,
      id: items.id,
      reason: items.hiddenReason,
    })
    .from(items)
    .orderBy(asc(items.id))

/** Which items are approved and which hidden. */
const decided = async () =>
  (await itemsNow()).map((item) => (item.hidden ? 'hidden' : item.approved ? 'approved' : 'open'))

const logged = async () => (await database.db.select().from(auditLog)).map((entry) => entry.action)

/** Where an action or page redirected to. */
async function redirectOf(call: () => Promise<unknown>) {
  try {
    await call()
  } catch (error) {
    if (error instanceof Redirect) {
      return error.url
    }

    throw error
  }

  return undefined
}

const page = async (mail: number | string, searchParams: Record<string, string> = {}) =>
  DoubtfulMailPage({
    params: Promise.resolve({ nummer: String(mail) }),
    searchParams: Promise.resolve(searchParams),
  })

/** The markup of the page, without the comments React puts between pieces of text. */
const render = async (mail: number, searchParams: Record<string, string> = {}) =>
  renderToStaticMarkup(await page(mail, searchParams)).replaceAll('<!-- -->', '')

/** The accessible names of the buttons: the aria-label, else the text. */
const buttonNames = (html: string) =>
  [...html.matchAll(/<button([^>]*)>(.*?)<\/button>/g)].map(
    ([, attributes, content]) => /aria-label="([^"]*)"/.exec(attributes ?? '')?.[1] ?? content,
  )

/** Every action of the page, called with the numbers a form would send. */
const actions = (mail: number, line: number) => [
  () => submitDoubtfulApprove(mail, line),
  () => submitDoubtfulReject(mail, line),
  () => submitDoubtfulApproveAll(mail),
  () => submitDoubtfulRejectAll(mail),
  () => submitDoubtfulUndo(mail, line),
]

/** A mail with an open line, an approved one and one that is not placed. */
async function threeLines() {
  const open = await doubtful('open')
  const approved = await doubtful('geplaatst', { approvedAt: new Date() })
  const hidden = await doubtful('verborgen', { hiddenAt: new Date(), hiddenReason: 'Niet over de club' })

  return { approved, hidden, mail: await addMail('2026-12-13 07:00', open, approved, hidden), open }
}

describe('who may open the page and use it', () => {
  it('sends somebody without a session to the login with the number of the mail', async () => {
    const { mail, open } = await threeLines()
    const login = `/beheer/inloggen?twijfel=${mail}`
    const before = await itemsNow()

    expect(await redirectOf(() => page(mail))).toBe(login)

    for (const action of actions(mail, open)) {
      expect(await redirectOf(action)).toBe(login)
    }

    expect(await itemsNow()).toEqual(before)
    expect(await logged()).toEqual([])
  })

  it('does not count the session of a supporter', async () => {
    const { mail, open } = await threeLines()

    jar.set(supporterKind.cookie.name, 'x'.repeat(43))

    expect(await redirectOf(() => submitDoubtfulApprove(mail, open))).toBe(`/beheer/inloggen?twijfel=${mail}`)
  })

  it('leads something that is no number to the login without a number', async () => {
    expect(await redirectOf(() => page('12x'))).toBe('/beheer/inloggen')
  })

  it('does not exist for an author, and an author changes nothing', async () => {
    const { mail, open } = await threeLines()
    const before = await itemsNow()

    await logInAs('author')

    await expect(page(mail)).rejects.toThrow('not found')

    for (const action of actions(mail, open)) {
      await expect(action()).rejects.toThrow('not found')
    }

    expect(await itemsNow()).toEqual(before)
    expect(await logged()).toEqual([])
  })

  it.each(['owner', 'editor'] as const)('is there for the %s', async (role) => {
    const { mail } = await threeLines()

    await logInAs(role)

    expect(await render(mail)).toContain('Twijfelgevallen')
    expect(metadata.robots).toEqual({ follow: false, index: false })
  })

  it('is not there for a number without a mail', async () => {
    await logInAs('editor')

    await expect(page(999_999)).rejects.toThrow('not found')
  })

  it('is not there for a moment that had nothing to mail', async () => {
    const [moment] = await database.db
      .insert(doubtfulMails)
      .values({ doneAt: new Date(), moment: '2026-12-13 15:00' })
      .$returningId()

    await logInAs('editor')

    await expect(page(moment!.id)).rejects.toThrow('not found')
  })

  it('is there for a mail that is being sent, which has its lines already', async () => {
    const mail = await addMail('2026-12-13 07:00', await doubtful('een'))

    await database.db.update(doubtfulMails).set({ doneAt: null, sentAt: null })
    await logInAs('editor')

    expect(await render(mail)).toContain('Kop een')
  })

  it('changes nothing when it is opened, whatever the address says', async () => {
    const { mail, open } = await threeLines()
    const before = await itemsNow()

    await logInAs('editor')
    await render(mail)
    await render(mail, { gedaan: 'geplaatst', regel: String(open) })
    await render(mail, { aantal: '3', gedaan: 'alles-geplaatst', over: '0' })

    expect(await itemsNow()).toEqual(before)
    expect(await logged()).toEqual([])
  })
})

describe('the lines', () => {
  it('show the headline as a link, the source and where each line stands', async () => {
    const { mail, open } = await threeLines()

    await logInAs('editor')

    const html = await render(mail)

    expect(html).toContain('href="https://krant.test/open"')
    expect(html).toContain('krant.test')
    expect(html).toContain(`id="regel-${open}"`)
    expect(html).toContain('op de site')
    expect(html).toContain('niet geplaatst')
    expect(html).toContain('De mail van zondag 13 december om 07:00.')
  })

  it('name the item in every button, and give each state its own buttons', async () => {
    const { mail } = await threeLines()

    await logInAs('editor')

    expect(buttonNames(await render(mail))).toEqual([
      'Alles op de site zetten (1 regel)',
      'Alles niet plaatsen (1 regel)',
      'Op de site zetten: Kop open',
      'Niet plaatsen: Kop open',
      'Herstellen: Kop geplaatst',
      'Herstellen: Kop verborgen',
    ])
  })

  it('show the same headline of two sources as one line', async () => {
    const first = await doubtful('een', { title: 'Zelfde kop' })
    const second = await doubtful('twee', { title: 'Zelfde kop' }, otherSource)
    const mail = await addMail('2026-12-13 07:00', first, second)

    await logInAs('editor')

    const html = await render(mail)

    expect(html).toContain('krant.test, omroep.test')
    expect(buttonNames(html)).toContain('Alles op de site zetten (1 regel)')
  })

  it('show an item that the filter now finds relevant as on the site, without a button', async () => {
    const item = await addItem(database, ids, 'relevant', { relevance: 'relevant' })
    const mail = await addMail('2026-12-13 07:00', item)

    await logInAs('editor')

    const html = await render(mail)

    expect(html).toContain('het filter vindt dit bericht relevant')
    expect(buttonNames(html)).toEqual([])
  })

  it('send a line that is hidden for another reason to Berichten', async () => {
    const item = await doubtful('anders')
    const mail = await addMail('2026-12-13 07:00', item)
    const userId = await logInAs('editor')

    await hideItem(database.db, userId, item, 'Dubbel', new Date())

    const html = await render(mail)

    expect(html).toContain('Reden: Dubbel. Herstellen doe je bij Berichten.')
    expect(buttonNames(html)).toEqual([])
  })

  it('give a screen reader the full day of a decision of this week, and once (#2170)', async () => {
    const at = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000)
    const approved = await doubtful('geplaatst', { approvedAt: at })
    const rejected = await doubtful('afgewezen', { hiddenAt: at, hiddenReason: 'Niet over de club' })
    const other = await doubtful('dubbel', { threadKey: 'verhaal' })
    const mail = await addMail('2026-12-13 07:00', approved, rejected, other)
    const userId = await logInAs('editor')

    await hideStory(database.db, userId, other, 'Dubbel', at)

    const html = await render(mail)

    for (const words of ['Op de site gezet op', 'Niet geplaatst op', 'Het verhaal is verborgen op']) {
      expect(seen(html)).toMatch(new RegExp(`${words} (?:ma|di|wo|do|vr|za|zo) \\d\\d:\\d\\d door`))
      expect(heard(html)).toMatch(
        new RegExp(`${words} (?:maan|dins|woens|donder|vrij|zater|zon)dag \\d\\d:\\d\\d door`),
      )
    }
  })

  it('leave out an item that is gone', async () => {
    const gone = await doubtful('weg')
    const mail = await addMail('2026-12-13 07:00', gone)

    await database.db.delete(items).where(eq(items.id, gone))
    await logInAs('editor')

    expect(await render(mail)).toContain('De berichten van deze mail bestaan niet meer.')
  })
})

describe('a decision', () => {
  it('"Op de site zetten" approves the item, as in Berichten', async () => {
    const item = await doubtful('een')
    const mail = await addMail('2026-12-13 07:00', item)
    const userId = await logInAs('editor')

    expect(await redirectOf(() => submitDoubtfulApprove(mail, item))).toBe(
      `/beheer/berichten/mail/${mail}?gedaan=geplaatst&regel=${item}`,
    )

    const [row] = await database.db.select().from(items).where(eq(items.id, item))

    expect(row?.approvedBy).toBe(userId)
    expect(row?.approvedAt).toBeInstanceOf(Date)
    expect(await logged()).toEqual(['item.approve'])
    expect(await render(mail, { gedaan: 'geplaatst', regel: String(item) })).toContain(
      'Kop een. Staat binnen vijf minuten op de site.',
    )
  })

  it('"Niet plaatsen" hides every copy of the line with the fixed reason, and no later versions', async () => {
    const first = await doubtful('een', { threadKey: 'verhaal', title: 'Zelfde kop' })
    const second = await doubtful('twee', { title: 'Zelfde kop' }, otherSource)
    const mail = await addMail('2026-12-13 07:00', first, second)
    const userId = await logInAs('editor')

    expect(await redirectOf(() => submitDoubtfulReject(mail, first))).toBe(
      `/beheer/berichten/mail/${mail}?gedaan=niet-geplaatst&regel=${first}`,
    )

    const rows = await database.db.select().from(items)

    expect(rows.map((row) => [row.hiddenReason, row.hiddenBy])).toEqual([
      ['Niet over de club', userId],
      ['Niet over de club', userId],
    ])
    expect(await logged()).toEqual(['item.hide', 'item.hide'])
    // Only "Verberg" of Berichten remembers a story (#2147).
    expect(await database.db.select().from(hiddenStories)).toEqual([])
  })

  it('is left as it is when somebody decided the line already', async () => {
    const { approved, mail } = await threeLines()
    const before = await itemsNow()

    await logInAs('editor')

    expect(await redirectOf(() => submitDoubtfulReject(mail, approved))).toBe(
      `/beheer/berichten/mail/${mail}?gedaan=al-besloten&regel=${approved}`,
    )
    expect(await itemsNow()).toEqual(before)
    expect(await render(mail, { gedaan: 'al-besloten', regel: String(approved) })).toContain(
      'Over dit bericht was al besloten.',
    )
  })

  it('changes nothing for an item that was not in the mail, whatever the form sends', async () => {
    const { mail } = await threeLines()
    const outside = await doubtful('buiten')
    const before = await itemsNow()

    await logInAs('editor')

    for (const action of [
      () => submitDoubtfulApprove(mail, outside),
      () => submitDoubtfulReject(mail, outside),
      () => submitDoubtfulUndo(mail, outside),
    ]) {
      expect(await redirectOf(action)).toBe(`/beheer/berichten/mail/${mail}?fout=weg`)
    }

    expect(await itemsNow()).toEqual(before)
    expect(await render(mail, { fout: 'weg' })).toContain('Dit bericht staat niet in deze mail')
  })

  it.each([
    ['submitDoubtfulApproveAll', submitDoubtfulApproveAll, 'approved', 'alles-geplaatst', 'op de site gezet'],
    ['submitDoubtfulRejectAll', submitDoubtfulRejectAll, 'hidden', 'alles-niet-geplaatst', 'niet geplaatst'],
  ] as const)('%s decides the open lines of this mail and no other item', async (_, action, state, gedaan, words) => {
    const { mail } = await threeLines()

    await addMail('2026-12-13 15:00', await doubtful('andere-mail'))
    await doubtful('geen-mail')
    await logInAs('editor')

    expect(await redirectOf(() => action(mail))).toBe(`/beheer/berichten/mail/${mail}?aantal=1&gedaan=${gedaan}&over=2`)
    // The open line of this mail, the two decided ones as they were, and the others.
    expect(await decided()).toEqual([state, 'approved', 'hidden', 'open', 'open'])
    expect(await render(mail, { aantal: '1', gedaan, over: '2' })).toContain(
      `1 regel ${words}, 2 overgeslagen. Daarover was al besloten.`,
    )
  })

  it('shows no notice of an action that did not happen', async () => {
    const { mail, open } = await threeLines()

    await logInAs('editor')

    for (const address of [
      { gedaan: 'geplaatst', regel: String(open) },
      { gedaan: 'niet-geplaatst', regel: String(open) },
      { gedaan: 'al-besloten', regel: String(open) },
      { aantal: '3', gedaan: 'alles-geplaatst', over: '0' },
      { aantal: '7', gedaan: 'alles-niet-geplaatst', over: '2' },
    ]) {
      expect(await render(mail, address), JSON.stringify(address)).not.toContain('gedaan-kop')
    }
  })
})

describe('"Herstellen"', () => {
  it('takes an approval back', async () => {
    const item = await doubtful('een')
    const mail = await addMail('2026-12-13 07:00', item)

    await logInAs('editor')
    await redirectOf(() => submitDoubtfulApprove(mail, item))

    expect(await redirectOf(() => submitDoubtfulUndo(mail, item))).toBe(
      `/beheer/berichten/mail/${mail}?gedaan=teruggedraaid&regel=${item}`,
    )
    expect(await decided()).toEqual(['open'])
    expect(await logged()).toEqual(['item.approve', 'item.unapprove'])
    expect(await render(mail, { gedaan: 'teruggedraaid', regel: String(item) })).toContain('Teruggedraaid')
  })

  it('takes "Niet plaatsen" back', async () => {
    const item = await doubtful('een')
    const mail = await addMail('2026-12-13 07:00', item)

    await logInAs('editor')
    await redirectOf(() => submitDoubtfulReject(mail, item))
    await redirectOf(() => submitDoubtfulUndo(mail, item))

    expect(await decided()).toEqual(['open'])
    expect(await logged()).toEqual(['item.hide', 'item.show'])
  })

  it('leaves a line that is hidden for another reason', async () => {
    const item = await doubtful('een')
    const mail = await addMail('2026-12-13 07:00', item)
    const userId = await logInAs('editor')

    await hideItem(database.db, userId, item, 'Dubbel', new Date())
    await redirectOf(() => submitDoubtfulUndo(mail, item))

    expect(await decided()).toEqual(['hidden'])
  })
})

// A story that "Verberg" of Berichten hid (issue 2157): the database remembers it, and only
// "Toon weer" there brings it back.
describe('a hidden story', () => {
  /** An item with a key, so "Verberg" remembers its story, in a mail of its own. */
  async function mailedStory(overrides: Partial<typeof items.$inferInsert> = {}) {
    const item = await doubtful('een', { threadKey: 'verhaal', ...overrides })

    return { item, mail: await addMail('2026-12-13 07:00', item), userId: await logInAs('editor') }
  }

  /** What the page says of a line of a hidden story, as it is on screen. */
  const sentences = (html: string) =>
    [...seen(html).matchAll(/Het verhaal is verborgen op .*?“Toon weer”\./g)].map(([found]) => found)

  /** The names of the buttons of the lines. */
  const lineButtons = async (mail: number) => buttonNames(await render(mail))

  const hidden = async () => (await itemsNow()).map((item) => item.hidden !== null)

  it.each([['Dubbel'], ['Niet over de club']])(
    'has no button after "Niet plaatsen" and then "Verberg" with the reason %s',
    async (reason) => {
      const { item, mail, userId } = await mailedStory()

      const at = new Date('2026-12-13T10:05:00Z')

      await redirectOf(() => submitDoubtfulReject(mail, item))
      await hideStory(database.db, userId, item, reason, at)

      const html = await render(mail)

      expect(buttonNames(html)).toEqual([])
      expect(html).toContain('niet geplaatst')
      expect(html).not.toContain('Niet geplaatst op')
      expect(sentences(html)).toEqual([
        `Het verhaal is verborgen op ${formatNewsTime(at, new Date())} door editor@example.org. Reden: ${reason}. Terugzetten doe je bij Berichten met “Toon weer”.`,
      ])
      expect(html).toContain('<a href="/beheer/berichten?toon=niet-op-de-site">Berichten</a>')
    },
  )

  it.each(actions(0, 0).map((_, index) => [index]))(
    'stays hidden after action %i of a page that was open already',
    async (index) => {
      const { item, mail, userId } = await mailedStory()

      await redirectOf(() => submitDoubtfulReject(mail, item))
      await hideStory(database.db, userId, item, 'Dubbel', new Date())

      const before = await itemsNow()
      const log = await logged()
      const address = await redirectOf(actions(mail, item)[index]!)

      expect(await itemsNow()).toEqual(before)
      expect(await logged()).toEqual(log)
      expect(address).toMatch(/gedaan=al-besloten|aantal=0/)
      expect(await render(mail, Object.fromEntries(new URLSearchParams(address!.split('?')[1])))).toContain(
        'Niets veranderd',
      )
    },
  )

  // The bug before issue 2157 could leave an item of a remembered story visible.
  it.each(actions(0, 0).map((_, index) => [index]))(
    'is left as it is by action %i, also for an item that is visible',
    async (index) => {
      const { item, mail, userId } = await mailedStory()

      await database.db.insert(hiddenStories).values({
        hiddenAt: new Date(),
        hiddenBy: userId,
        hiddenReason: 'Dubbel',
        sourceId: ids.sourceId,
        threadKey: 'verhaal',
      })
      await redirectOf(actions(mail, item)[index]!)

      expect(await decided()).toEqual(['open'])
      expect(await logged()).toEqual([])
      expect(await lineButtons(mail)).toEqual([])
    },
  )

  it('is hidden at every source of the publisher, and at no source of another one', async () => {
    const second = await addSource(database, 'tweede.test')

    await database.db.update(sources).set({ publisher: 'Uitgever' }).where(eq(sources.id, ids.sourceId))
    await database.db.update(sources).set({ publisher: 'Uitgever' }).where(eq(sources.id, second.sourceId))
    await database.db.update(sources).set({ publisher: 'Ander' }).where(eq(sources.id, otherSource.sourceId))

    const first = await doubtful('een', { threadKey: 'verhaal' })
    const paper = await doubtful('twee', { threadKey: 'verhaal' }, second)
    const other = await doubtful('drie', { threadKey: 'verhaal' }, otherSource)
    const mail = await addMail('2026-12-13 07:00', paper, other)
    const userId = await logInAs('editor')

    await hideStory(database.db, userId, first, 'Dubbel', new Date())
    // Only the row of the first paper says that the story is hidden.
    await database.db.update(items).set({ hiddenAt: null, hiddenBy: null, hiddenReason: null })

    expect((await lineButtons(mail)).slice(2)).toEqual(['Op de site zetten: Kop drie', 'Niet plaatsen: Kop drie'])
  })

  /** A line with a copy of a story that gets hidden and one of another story. */
  async function twoStories() {
    const first = await doubtful('een', { threadKey: 'verhaal', title: 'Zelfde kop' })
    const second = await doubtful('twee', { threadKey: 'ander', title: 'Zelfde kop' }, otherSource)

    return { first, mail: await addMail('2026-12-13 07:00', first, second), userId: await logInAs('editor') }
  }

  it.each([
    ['submitDoubtfulApprove', 'approved', (mail: number, line: number) => submitDoubtfulApprove(mail, line)],
    ['submitDoubtfulApproveAll', 'approved', (mail: number) => submitDoubtfulApproveAll(mail)],
    ['submitDoubtfulReject', 'hidden', (mail: number, line: number) => submitDoubtfulReject(mail, line)],
    ['submitDoubtfulRejectAll', 'hidden', (mail: number) => submitDoubtfulRejectAll(mail)],
  ] as const)('%s changes only the copy of the other story of a line', async (_, state, action) => {
    const { first, mail, userId } = await twoStories()

    await hideStory(database.db, userId, first, 'Dubbel', new Date())
    // Visible, so only the story says that the page leaves it.
    await database.db.update(items).set({ hiddenAt: null, hiddenBy: null, hiddenReason: null })

    expect((await lineButtons(mail)).slice(2)).toEqual(['Op de site zetten: Zelfde kop', 'Niet plaatsen: Zelfde kop'])

    await redirectOf(() => action(mail, first))

    expect(await decided()).toEqual(['open', state])
    expect(sentences(await render(mail))).toEqual([])
  })

  it('says of each hidden story of a line who hid it, when and why, the linked one first', async () => {
    const { first, mail, userId } = await twoStories()
    const [, second] = await itemsNow()
    const earlier = new Date('2026-12-13T09:00:00Z')
    const later = new Date('2026-12-13T10:00:00Z')

    await hideStory(database.db, userId, first, 'Dubbel', earlier)
    await hideStory(database.db, userId, second!.id, 'Reclame', later)

    const html = await render(mail)
    const said = (at: Date, reason: string) =>
      `Het verhaal is verborgen op ${formatNewsTime(at, new Date())} door editor@example.org. Reden: ${reason}. Terugzetten doe je bij Berichten met “Toon weer”.`

    expect(html).toContain('href="https://krant.test/een"')
    expect(sentences(html)).toEqual([said(earlier, 'Dubbel'), said(later, 'Reclame')])
    expect(buttonNames(html)).toEqual([])
  })

  it('says it once for the copies of one story at two sources of a publisher', async () => {
    const paper = await addSource(database, 'tweede.test')

    await database.db.update(sources).set({ publisher: 'Uitgever' }).where(eq(sources.id, ids.sourceId))
    await database.db.update(sources).set({ publisher: 'Uitgever' }).where(eq(sources.id, paper.sourceId))

    const first = await doubtful('een', { threadKey: 'verhaal', title: 'Zelfde kop' })
    const second = await doubtful('twee', { threadKey: 'verhaal', title: 'Zelfde kop' }, paper)
    const mail = await addMail('2026-12-13 07:00', first, second)
    const userId = await logInAs('editor')

    await hideStory(database.db, userId, first, 'Dubbel', new Date())

    expect(sentences(await render(mail))).toHaveLength(1)
  })

  it('"Herstellen" shows only the copy of the other story of a line', async () => {
    const { first, mail, userId } = await twoStories()

    await redirectOf(() => submitDoubtfulReject(mail, first))
    await hideStory(database.db, userId, first, 'Dubbel', new Date())

    expect(await lineButtons(mail)).toEqual(['Herstellen: Zelfde kop'])

    await redirectOf(() => submitDoubtfulUndo(mail, first))

    expect(await decided()).toEqual(['hidden', 'open'])
  })

  it('names the headline of the other story in a line with a new headline there', async () => {
    const { first, mail, userId } = await twoStories()

    await database.db.update(items).set({ title: 'Nieuwe kop' }).where(eq(items.sourceId, otherSource.sourceId))
    await hideStory(database.db, userId, first, 'Dubbel', new Date())

    const html = await render(mail)

    expect(html).toContain('href="https://krant.test/twee"')
    expect(buttonNames(html).slice(2)).toEqual(['Op de site zetten: Nieuwe kop', 'Niet plaatsen: Nieuwe kop'])
  })

  it('says that nothing changed after "Herstellen" of an old page, on a line that is open now', async () => {
    const { first, mail, userId } = await twoStories()

    await database.db.update(items).set({ approvedAt: new Date() }).where(eq(items.id, first))
    await hideStory(database.db, userId, first, 'Dubbel', new Date())

    const address = await redirectOf(() => submitDoubtfulUndo(mail, first))
    const html = await render(mail, Object.fromEntries(new URLSearchParams(address!.split('?')[1])))

    expect(address).toContain('gedaan=al-besloten')
    expect(html).toContain('Niets veranderd')
    expect(buttonNames(html)).toContain('Niet plaatsen: Zelfde kop')
  })

  it('is what it was before after "Toon weer"', async () => {
    const { item, mail, userId } = await mailedStory()

    await hideStory(database.db, userId, item, 'Dubbel', new Date())
    await showStory(database.db, userId, item, new Date())

    expect((await lineButtons(mail)).slice(2)).toEqual(['Op de site zetten: Kop een', 'Niet plaatsen: Kop een'])

    await redirectOf(() => submitDoubtfulReject(mail, item))
    expect(await lineButtons(mail)).toEqual(['Herstellen: Kop een'])

    await redirectOf(() => submitDoubtfulUndo(mail, item))
    expect(await decided()).toEqual(['open'])
  })

  it('runs a decision again after a deadlock on the change of an item', async () => {
    const item = await doubtful('een')
    const mail = await addMail('2026-12-13 07:00', item)
    const userId = await logInAs('editor')

    let locked: () => void
    const isLocked = new Promise<void>((resolve) => {
      locked = resolve
    })
    // Holds the account of the editor, which the change of the item needs, and then asks for
    // the item. It has changed more rows, so the database ends the decision and not this one.
    const meanwhile = database.db.transaction(async (transaction) => {
      await transaction
        .insert(clubs)
        .values(Array.from({ length: 20 }, (_, number) => ({ name: `Club ${number}`, slug: `deadlock-${number}` })))
      await transaction.select({ id: adminUsers.id }).from(adminUsers).where(eq(adminUsers.id, userId)).for('update')
      locked()
      await untilOneWaits(database.pool)
      await transaction.select({ id: items.id }).from(items).where(eq(items.id, item)).for('update')
    })

    await isLocked

    await expect(redirectOf(() => submitDoubtfulApprove(mail, item))).resolves.toContain('gedaan=geplaatst')
    await meanwhile
    expect(await decided()).toEqual(['approved'])
    expect(await logged()).toEqual(['item.approve'])

    await database.db.delete(clubs)
  })

  // Whichever of the two gets to the database first, the story ends up hidden.
  it.each(['Verberg', 'Herstellen'])('stays hidden when %s comes first of two at once', async (firstPressed) => {
    const { item, mail, userId } = await mailedStory()

    await redirectOf(() => submitDoubtfulReject(mail, item))

    let locked: () => void
    let release: () => void
    const isLocked = new Promise<void>((resolve) => {
      locked = resolve
    })
    const released = new Promise<void>((resolve) => {
      release = resolve
    })
    // Holds the item, so both editors are at work at the same moment.
    const meanwhile = database.db.transaction(async (transaction) => {
      await transaction.select({ id: items.id }).from(items).where(eq(items.id, item)).for('update')
      locked()
      await released
    })

    await isLocked

    const verberg = () => hideStory(database.db, userId, item, 'Dubbel', new Date())
    const herstellen = () => redirectOf(() => submitDoubtfulUndo(mail, item))
    const [one, two] = firstPressed === 'Verberg' ? [verberg, herstellen] : [herstellen, verberg]
    const first = one()

    await untilOneWaits(database.pool)

    const second = two()

    await untilOneWaits(database.pool, 2)
    release!()
    await Promise.all([first, second, meanwhile])

    expect(await hidden()).toEqual([true])
    expect(await database.db.select().from(hiddenStories)).toHaveLength(1)
  })

  it('stays hidden when the import moves an item into it while "Herstellen" waits', async () => {
    const { item, mail, userId } = await mailedStory()
    const other = await doubtful('twee', { threadKey: 'verborgen' })

    await redirectOf(() => submitDoubtfulReject(mail, item))
    await hideStory(database.db, userId, other, 'Dubbel', new Date())

    let locked: () => void
    const isLocked = new Promise<void>((resolve) => {
      locked = resolve
    })
    const meanwhile = database.db.transaction(async (transaction) => {
      await transaction.update(items).set({ threadKey: 'verborgen' }).where(eq(items.id, item))
      locked()
      await untilOneWaits(database.pool)
    })

    await isLocked
    await redirectOf(() => submitDoubtfulUndo(mail, item))
    await meanwhile

    expect(await hidden()).toEqual([true, true])
  })
})
