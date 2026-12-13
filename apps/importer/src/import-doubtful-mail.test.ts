import type { TestDatabase } from '@fansite/db/test-database'
import type { Mail } from '@fansite/shared/mail'

import { adminUsers, doubtfulMails, feeds, importRuns, sources } from '@fansite/db/schema'
import { createTestDatabase } from '@fansite/db/test-database'
import { MailError } from '@fansite/shared/mail'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import type { TestServer } from './test-server.ts'

import { runImport } from './import-feeds.ts'
import { fetcherFor, reply, startServer } from './test-server.ts'

// 15:05 on 13 December 2026 in Dutch time.
const now = new Date('2026-12-13T14:05:00Z')
const settings = {
  MAIL_FROM: 'fansite@example.org',
  SITE_ENV: 'acceptance',
  SMTP_HOST: 'mail.example.org',
  SMTP_PASSWORD: 'geheim',
  SMTP_PORT: '465',
  SMTP_USER: 'fansite@example.org',
}
// A headline that names only the town, which the filter holds as doubtful.
const headline = 'Brand in Heerenveen'
const feed = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>Feed</title><item><title>${headline}</title><link>https://krant.test/brand</link><guid isPermaLink="false">brand</guid><pubDate>Sun, 13 Dec 2026 13:00:00 GMT</pubDate></item></channel></rss>`

let database: TestDatabase
let lines: string[]
let mails: Mail[]
const servers: TestServer[] = []

beforeAll(async () => {
  database = await createTestDatabase()
})

afterAll(async () => {
  await database?.drop()
})

beforeEach(async () => {
  lines = []
  mails = []

  for (const table of [doubtfulMails, sources, adminUsers, importRuns]) {
    await database.db.delete(table)
  }

  await database.db.insert(adminUsers).values({ doubtfulMail: true, email: 'sanne@example.org', role: 'owner' })

  const server = await startServer({
    '/rss/': reply(200, feed, { 'Content-Type': 'text/xml; charset=utf-8' }),
  })

  servers.push(server)

  const [source] = await database.db
    .insert(sources)
    .values({ domain: 'krant.test', kind: 'news', name: 'De Krant' })
    .$returningId()

  await database.db.insert(feeds).values({ filter: 'club', sourceId: source?.id ?? 0, url: `${server.origin}/rss/` })
})

afterEach(async () => {
  await Promise.all(servers.splice(0).map((server) => server.close()))
})

function run({
  env = settings,
  send = (mail: Mail) => {
    mails.push(mail)

    return Promise.resolve()
  },
}: { env?: Record<string, string | undefined>; send?: (mail: Mail) => Promise<void> } = {}) {
  return runImport(database.url, {
    clock: () => now,
    doubtfulMail: { env, send },
    makeFetcher: () => fetcherFor(servers),
    wikipediaOrigin: null,
    write: (line) => lines.push(line),
  })
}

describe('the mail about doubtful items in the import', () => {
  it('has what the same run read from the feeds, and logs counts only', async () => {
    expect(await run()).toBe(0)

    expect(mails.map((mail) => mail.to)).toEqual(['sanne@example.org'])
    expect(mails[0]?.text).toContain(headline)
    expect(lines).toContain('Doubtful mail: 1 line, 1 sent, 0 failed')
    expect(lines.filter((line) => line.startsWith('Doubtful mail')).join()).not.toMatch(/Brand|example\.org|Krant/u)
  })

  it('leaves a mail that does not go out as a warning with a code, and the run succeeds', async () => {
    const send = () => Promise.reject(new MailError(`no mail to sanne@example.org about ${headline}`, 'EAUTH'))

    expect(await run({ send })).toBe(0)

    expect(lines).toContain('Doubtful mail: warning, 1 line, 0 sent, 1 failed (EAUTH)')
    expect(lines.join('\n')).not.toMatch(/example\.org/u)
  })

  it('warns with a name only, and succeeds, when the step itself fails', async () => {
    expect(await run({ env: { SITE_ENV: 'acceptance' } })).toBe(0)

    expect(mails).toEqual([])
    expect(lines.filter((line) => line.startsWith('Doubtful mail'))).toEqual([
      'Doubtful mail: warning, not sent (Error)',
    ])
  })
})
