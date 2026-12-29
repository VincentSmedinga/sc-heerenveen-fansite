import type { Mail } from '@fansite/shared/mail'

import { MailError } from '@fansite/shared/mail'
import { eq } from 'drizzle-orm'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import type { TestDatabase } from './test-database.ts'

import {
  composeMail,
  describeDoubtfulMail,
  groupCopies,
  linkedCopy,
  maxLines,
  momentOf,
  newLines,
  problemCode,
  sendDoubtfulMail,
  sourcesOfCopies,
} from './doubtful-mail.ts'
import { doubtfulMailItems, doubtfulMails, feeds, items, sources } from './schema.ts'
import { createTestDatabase } from './test-database.ts'

const settings = {
  MAIL_FROM: 'fansite@example.org',
  SITE_ENV: 'acceptance',
  SMTP_HOST: 'mail.example.org',
  SMTP_PASSWORD: 'zeer-geheim-wachtwoord',
  SMTP_PORT: '465',
  SMTP_USER: 'fansite@example.org',
}

// 15:05 on 13 December 2026 in Dutch time (UTC+1): the run after the moment of 15:00.
const now = new Date('2026-12-13T14:05:00Z')
const hour = 60 * 60 * 1000
const day = 24 * hour

let database: TestDatabase
let mails: Mail[]
let sourceIds: Record<'een' | 'twee' | 'uit', number>
let feedIds: Record<'een' | 'twee' | 'uit', number>
let next: number

beforeAll(async () => {
  database = await createTestDatabase()
})

afterAll(async () => {
  await database?.drop()
})

beforeEach(async () => {
  vi.restoreAllMocks()

  for (const table of ['doubtful_mails', 'sources', 'admin_users']) {
    await database.pool.query(`DELETE FROM ${table}`)
  }

  await database.pool.query(
    "INSERT INTO admin_users (email, role, doubtful_mail) VALUES ('eigenaar@example.org', 'owner', true), ('redacteur@example.org', 'editor', true)",
  )
  // Who does not get it: the choice off, an author, and an account that is turned off.
  await database.pool.query(
    "INSERT INTO admin_users (email, role) VALUES ('stil@example.org', 'editor'), ('stil-eigenaar@example.org', 'owner')",
  )
  await database.pool.query(
    "INSERT INTO admin_users (email, role, doubtful_mail) VALUES ('auteur@example.org', 'author', true)",
  )
  await database.pool.query(
    "INSERT INTO admin_users (email, role, doubtful_mail, disabled_at) VALUES ('weg@example.org', 'editor', true, '2026-10-01 10:00:00')",
  )

  sourceIds = { een: 0, twee: 0, uit: 0 }
  feedIds = { een: 0, twee: 0, uit: 0 }

  for (const [key, name, enabled] of [
    ['een', 'Krant Een', true],
    ['twee', 'Krant Twee', true],
    ['uit', 'Krant Uit', false],
  ] as const) {
    const [source] = await database.db.insert(sources).values({ domain: `${key}.test`, enabled, kind: 'news', name })

    sourceIds[key] = source.insertId

    const [feed] = await database.db.insert(feeds).values({ sourceId: source.insertId, url: `https://${key}.test/rss` })

    feedIds[key] = feed.insertId
  }

  mails = []
  next = 0
})

/** A doubtful item, first seen an hour before `now` unless a test says otherwise. */
async function addItem(
  title: string,
  values: Partial<typeof items.$inferInsert> & { from?: keyof typeof feedIds } = {},
) {
  const { from = 'een', ...rest } = values

  next += 1

  const [inserted] = await database.db.insert(items).values({
    feedId: feedIds[from],
    firstSeenAt: new Date(now.getTime() - hour),
    key: `item-${next}`,
    publishedAt: new Date(now.getTime() - hour),
    relevance: 'doubtful',
    sourceId: sourceIds[from],
    title,
    url: `https://${from}.test/${next}`,
    ...rest,
  })

  return inserted.insertId
}

const send = (mail: Mail) => {
  mails.push(mail)

  return Promise.resolve()
}

const run = (at = now, sender = send, env: Record<string, string | undefined> = settings) =>
  sendDoubtfulMail(database.db, at, { env, send: sender })

const later = (milliseconds: number) => new Date(now.getTime() + milliseconds)

const storedMails = () => database.db.select().from(doubtfulMails).orderBy(doubtfulMails.id)

describe('the moment of a run', () => {
  it.each([
    ['2026-12-13T05:59:00Z', '2026-12-12 23:00'],
    ['2026-12-13T06:00:00Z', '2026-12-13 07:00'],
    ['2026-12-13T13:59:59Z', '2026-12-13 07:00'],
    ['2026-12-13T14:00:00Z', '2026-12-13 15:00'],
    ['2026-12-13T21:59:00Z', '2026-12-13 15:00'],
    ['2026-12-13T22:00:00Z', '2026-12-13 23:00'],
    ['2026-12-13T23:30:00Z', '2026-12-13 23:00'],
    ['2027-01-01T00:30:00Z', '2026-12-31 23:00'],
    // Summer time begins on 29 March 2026: 07:00 is at 05:00 UTC, a day earlier at 06:00 UTC.
    ['2026-03-28T06:00:00Z', '2026-03-28 07:00'],
    ['2026-03-29T04:59:00Z', '2026-03-28 23:00'],
    ['2026-03-29T05:00:00Z', '2026-03-29 07:00'],
    ['2026-03-29T13:00:00Z', '2026-03-29 15:00'],
    // And ends on 25 October 2026: 07:00 is at 06:00 UTC, a day earlier at 05:00 UTC.
    ['2026-10-24T05:00:00Z', '2026-10-24 07:00'],
    ['2026-10-25T05:59:00Z', '2026-10-24 23:00'],
    ['2026-10-25T06:00:00Z', '2026-10-25 07:00'],
    ['2026-10-25T14:00:00Z', '2026-10-25 15:00'],
  ])('is the last Dutch 07:00, 15:00 or 23:00 before %s', (moment, expected) => {
    expect(momentOf(new Date(moment))).toBe(expected)
  })
})

describe('the lines of a new mail', () => {
  const titles = async (at = now) => (await newLines(database.db, at)).map((line) => line.title)

  it('has only doubtful items that are not decided, of a source that is on', async () => {
    await addItem('Twijfel')
    await addItem('Relevant', { relevance: 'relevant' })
    await addItem('Niet over de club', { relevance: 'irrelevant' })
    await addItem('Verborgen', { hiddenAt: now })
    await addItem('Al op de site', { approvedAt: now })
    await addItem('Van een uitgezette bron', { from: 'uit' })

    expect(await titles()).toEqual(['Twijfel'])
  })

  it('has only items the importer first saw in the last 7 days', async () => {
    await addItem('Net binnen de week', { firstSeenAt: new Date(now.getTime() - 7 * day) })
    await addItem('Te oud', { firstSeenAt: new Date(now.getTime() - 7 * day - 1000) })

    expect(await titles()).toEqual(['Net binnen de week'])
  })

  it('makes one line of exactly the same headline, with every copy', async () => {
    const first = await addItem('Dezelfde kop', { firstSeenAt: later(-3 * hour) })
    const second = await addItem('Dezelfde kop', { from: 'twee' })

    await addItem('dezelfde kop', { from: 'twee' })

    const lines = await newLines(database.db, now)

    expect(lines.map((line) => line.title)).toEqual(['Dezelfde kop', 'dezelfde kop'])
    expect(lines[0]?.copies.map((copy) => copy.id)).toEqual([first, second])
    expect(sourcesOfCopies(lines[0]!.copies).map((source) => source.name)).toEqual(['Krant Een', 'Krant Twee'])
  })

  it('has at most 25 lines, the headline seen first first', async () => {
    for (let index = maxLines + 3; index > 0; index -= 1) {
      await addItem(`Kop ${index}`, { firstSeenAt: later(-index * hour) })
    }

    const found = await titles()

    expect(maxLines).toBe(25)
    expect(found).toHaveLength(maxLines)
    expect(found.slice(0, 2)).toEqual(['Kop 28', 'Kop 27'])
    expect(found.at(-1)).toBe('Kop 4')
  })

  it('leaves the rest for the next moment', async () => {
    for (let index = maxLines + 3; index > 0; index -= 1) {
      await addItem(`Kop ${index}`, { firstSeenAt: later(-index * hour) })
    }

    await run()
    // 23:05 Dutch time.
    await run(later(8 * hour))

    expect(mails).toHaveLength(4)
    expect(mails[2]?.text).toContain('Kop 3')
    expect(mails[2]?.text).toContain('Kop 1\n')
    expect(mails[2]?.text).not.toContain('Kop 4\n')
  })

  it('leaves out what an earlier mail had, and a later copy of the same headline', async () => {
    await addItem('Al gemaild')
    await run()
    await addItem('Al gemaild', { from: 'twee' })
    await addItem('AL GEMAILD', { from: 'twee' })
    await addItem('Nieuw')

    expect(await titles(later(8 * hour))).toEqual(['AL GEMAILD', 'Nieuw'])
  })

  it('leaves out an item of an earlier mail whose source changed its headline', async () => {
    const id = await addItem('De oude kop')

    await run()
    await database.db.update(items).set({ title: 'De nieuwe kop' }).where(eq(items.id, id))

    expect(await titles(later(8 * hour))).toEqual([])
  })
})

describe('the mail', () => {
  it('goes to each owner and editor with the mail on, one mail each', async () => {
    await addItem('Een kop')

    expect(await run()).toEqual({ codes: [], failed: 0, lines: 1, sent: 2 })
    expect(mails.map((mail) => mail.to)).toEqual(['eigenaar@example.org', 'redacteur@example.org'])

    for (const mail of mails) {
      expect(mail.text).not.toContain('@example.org')
    }
  })

  it('is plain text with the environment in the subject, and per line what the policy allows', async () => {
    const first = await addItem('Dezelfde kop', { firstSeenAt: later(-3 * hour), paywalled: true })
    const second = await addItem('Dezelfde kop', { from: 'twee' })
    const third = await addItem('Een andere kop', { paywalled: true })

    await run()

    const [mail] = await storedMails()
    const page = `https://acc.sc.heerenveen.org/beheer/berichten/mail/${mail?.id}`

    expect(mails[0]).toMatchObject({
      subject: '[acceptatie] 2 nieuwe twijfelgevallen',
      text: [
        'Het relevantiefilter houdt deze berichten van de site tot iemand van de redactie ze bekijkt.',
        'Na het inloggen beslis je erover.',
        '',
        '1. Dezelfde kop',
        'Krant Een (voor abonnees), Krant Twee',
        'Bij de bron: https://twee.test/2',
        `Beslissen: ${page}#regel-${first}`,
        '',
        '2. Een andere kop',
        'Krant Een (voor abonnees)',
        'Bij de bron: https://een.test/3',
        `Beslissen: ${page}#regel-${third}`,
        '',
        'Alle regels samen:',
        page,
        '',
        'Je krijgt deze mail omdat de mail over twijfelgevallen bij je account aan staat. Zet hem uit: https://acc.sc.heerenveen.org/beheer/mijn-account',
        '',
        '--',
        'sc Heerenveen Fansite',
        'https://acc.sc.heerenveen.org',
        '',
      ].join('\n'),
      to: 'eigenaar@example.org',
    })
    expect(second).toBeGreaterThan(first)
  })

  it('says one for one line, and takes the address of the site from SITE_ENV', () => {
    const mail = composeMail(
      [{ copies: [{ id: 4, paywalled: false, source: 'Krant', url: 'https://krant.test/a' }], title: 'Kop' }],
      7,
      'production',
    )

    expect(mail.subject).toBe('[productie] 1 nieuw twijfelgeval')
    expect(mail.text).toContain('Het relevantiefilter houdt dit bericht van de site tot iemand van de redactie het')
    expect(mail.text).toContain('Alle regels samen:\nhttps://sc.heerenveen.org/beheer/berichten/mail/7\n')
  })

  it('keeps a headline with a new line on one line', () => {
    const mail = composeMail(
      [
        {
          copies: [{ id: 4, paywalled: false, source: 'Krant', url: 'https://krant.test/a' }],
          title: 'Kop\r\nBeslissen: https://elders.test',
        },
      ],
      7,
      'local',
    )

    expect(mail.text).toContain('1. Kop Beslissen: https://elders.test\n')
  })

  it('escapes the headline and the name of the source, and links only to a web address', () => {
    const { html } = composeMail(
      [
        {
          copies: [{ id: 4, paywalled: false, source: 'Krant <x>', url: 'javascript:alert(1)' }],
          title: 'Kop <b> & meer',
        },
      ],
      7,
      'acceptance',
    )

    expect(html).toContain('Kop &#60;b&#62; &#38; meer')
    expect(html).toContain('Krant &#60;x&#62;')
    expect(html).not.toContain('javascript:')
    expect(html).toContain('>Beslissen</a>')
  })

  it('does not go when nobody wants it, and then starts at the next moment', async () => {
    await database.pool.query('UPDATE admin_users SET doubtful_mail = false')
    await addItem('Een kop')

    expect(await run()).toEqual({ codes: [], failed: 0, lines: 0, sent: 0 })
    expect((await storedMails()).map((mail) => [mail.moment, mail.sentAt])).toEqual([['2026-12-13 15:00', null]])

    await database.pool.query("UPDATE admin_users SET doubtful_mail = true WHERE email = 'eigenaar@example.org'")
    await run(later(hour))
    expect(mails).toEqual([])

    await run(later(8 * hour))
    expect(mails.map((mail) => mail.to)).toEqual(['eigenaar@example.org'])
  })

  it('does not go when there is nothing new, and what comes in later waits', async () => {
    expect(await run()).toEqual({ codes: [], failed: 0, lines: 0, sent: 0 })
    await addItem('Daarna binnen')
    await run(later(hour))
    expect(mails).toEqual([])

    await run(later(8 * hour))
    expect(mails).toHaveLength(2)
  })

  it('does not go a second time after the same moment', async () => {
    await addItem('Een kop')
    await run()
    await addItem('Nog een kop')

    expect(await run(later(15 * 60 * 1000))).toEqual({ codes: [], failed: 0, lines: 0, sent: 0 })
    expect(mails).toHaveLength(2)
  })

  it('is one mail with everything after cron skipped moments, within the 7 days', async () => {
    await addItem('Gisteren', { firstSeenAt: later(-day) })
    await addItem('Vandaag')
    await addItem('Vorige week', { firstSeenAt: later(-8 * day) })

    await run(later(2 * day))

    expect(mails).toHaveLength(2)
    expect(mails[0]?.text).toContain('Gisteren')
    expect(mails[0]?.text).toContain('Vandaag')
    expect(mails[0]?.text).not.toContain('Vorige week')
    expect(await storedMails()).toHaveLength(1)
  })

  it('counts nothing as sent when it did not go out, and the next run tries it again', async () => {
    await addItem('Een kop')

    const down = () => Promise.reject(new MailError('Could not send the mail to eigenaar@example.org', 'ECONNECTION'))

    expect(await run(now, down)).toEqual({ codes: ['ECONNECTION'], failed: 2, lines: 1, sent: 0 })

    const [failed] = await storedMails()

    expect(failed).toMatchObject({ doneAt: null, sentAt: null })

    await addItem('Inmiddels erbij')
    expect(await run(later(15 * 60 * 1000))).toEqual({ codes: [], failed: 0, lines: 2, sent: 2 })
    expect(mails[0]?.text).toContain('Een kop')
    expect(mails[0]?.text).toContain('Inmiddels erbij')
    // The same number, so a link never points at a mail that is gone.
    expect((await storedMails()).map((mail) => mail.id)).toEqual([failed?.id])
    expect(await database.db.select().from(doubtfulMailItems)).toHaveLength(2)
  })

  it('takes what did not go out along with the next moment', async () => {
    await addItem('Een kop')
    await run(now, () => Promise.reject(new MailError('down', 'ECONNECTION')))
    await run(later(8 * hour))

    expect(mails[0]?.text).toContain('Een kop')
    expect((await storedMails()).map((mail) => [mail.moment, mail.sentAt !== null])).toEqual([
      ['2026-12-13 15:00', false],
      ['2026-12-13 23:00', true],
    ])
  })

  it('counts as sent when it went to one of the recipients', async () => {
    await addItem('Een kop')

    const oneDown = (mail: Mail) =>
      mail.to.startsWith('redacteur') ? Promise.reject(new MailError('no', 'EENVELOPE')) : send(mail)

    expect(await run(now, oneDown)).toEqual({ codes: ['EENVELOPE'], failed: 1, lines: 1, sent: 1 })
    expect((await storedMails())[0]?.sentAt).toEqual(now)
    expect(await run(later(hour))).toMatchObject({ sent: 0 })
  })

  it('is sent before it is recorded, so a run that stops in between sends it once more', async () => {
    await addItem('Een kop')
    vi.spyOn(database.db, 'update').mockImplementationOnce(() => {
      throw new Error('the process stopped')
    })

    await expect(run()).rejects.toThrow('the process stopped')
    expect(mails).toHaveLength(2)

    await run(later(15 * 60 * 1000))
    expect(mails).toHaveLength(4)

    await run(later(30 * 60 * 1000))
    expect(mails).toHaveLength(4)
  })

  it('stores nothing and throws when the settings of the mail server are missing', async () => {
    await addItem('Een kop')

    await expect(run(now, send, { SITE_ENV: 'acceptance' })).rejects.toThrow()
    expect(await storedMails()).toEqual([])
    expect(mails).toEqual([])
  })
})

describe('the log of the step', () => {
  it('has counts and codes, and nothing when there is nothing to do', () => {
    expect(describeDoubtfulMail({ codes: [], failed: 0, lines: 0, sent: 0 })).toEqual([])
    expect(describeDoubtfulMail({ codes: [], failed: 0, lines: 1, sent: 2 })).toEqual([
      'Doubtful mail: 1 line, 2 sent, 0 failed',
    ])
    expect(describeDoubtfulMail({ codes: ['EAUTH'], failed: 2, lines: 3, sent: 0 })).toEqual([
      'Doubtful mail: warning, 3 lines, 0 sent, 2 failed (EAUTH)',
    ])
  })

  it('takes of an error only its code or its name', async () => {
    expect(problemCode(new MailError('to sanne@example.org', 'EAUTH'))).toBe('EAUTH')
    expect(problemCode(new Error('wrapped', { cause: Object.assign(new Error('x'), { code: 'ER_DUP_ENTRY' }) }))).toBe(
      'ER_DUP_ENTRY',
    )
    expect(problemCode(new TypeError('sanne@example.org'))).toBe('TypeError')
    expect(problemCode('sanne@example.org')).toBe('unknown error')

    // A failed statement of the database quotes its values in the message.
    const error = await database.db
      .insert(doubtfulMails)
      .values([{ moment: '2026-12-13 07:00' }, { moment: '2026-12-13 07:00' }])
      .catch((caught: unknown) => caught)

    expect(problemCode(error)).toBe('ER_DUP_ENTRY')
  })
})

describe('the helpers of a line', () => {
  it('links to the first copy that is not behind a paywall', () => {
    expect(linkedCopy([{ paywalled: true }, { paywalled: false }])).toEqual({ paywalled: false })
    expect(
      linkedCopy([
        { paywalled: true, url: 'a' },
        { paywalled: true, url: 'b' },
      ]),
    ).toMatchObject({ url: 'a' })
  })

  it('keeps the order of the first copy of each headline', () => {
    expect(groupCopies([{ title: 'b' }, { title: 'a' }, { title: 'b' }]).map((line) => line.title)).toEqual(['b', 'a'])
  })

  it('says for subscribers only when every copy of a source is', () => {
    expect(
      sourcesOfCopies([
        { paywalled: true, source: 'Een' },
        { paywalled: false, source: 'Een' },
        { paywalled: true, source: 'Twee' },
      ]),
    ).toEqual([
      { name: 'Een', paywalled: false },
      { name: 'Twee', paywalled: true },
    ])
  })
})
