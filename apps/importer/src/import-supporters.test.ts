import type { AlertMail } from '@fansite/db/alerts'
import type { TestDatabase } from '@fansite/db/test-database'

import {
  clubs,
  importAlerts,
  importRuns,
  matchAppearances,
  matches,
  matchPlayerRatings,
  matchRecords,
  playerRatings,
  players,
  supporterLoginLinks,
  supporterReminders,
  supporters,
} from '@fansite/db/schema'
import { createTestDatabase } from '@fansite/db/test-database'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import { runImport } from './import-feeds.ts'

const now = new Date('2026-11-21T10:00:00Z')
const env = { SITE_ENV: 'acceptance' }

let database: TestDatabase
let lines: string[]
let sent: string[]

beforeAll(async () => {
  database = await createTestDatabase()
})

afterAll(async () => {
  await database?.drop()
})

beforeEach(async () => {
  lines = []
  sent = []
  await database.db.delete(importRuns)
  await database.db.delete(supporterLoginLinks)
  await database.db.delete(supporters)
})

function run(settings: Record<string, string>, at = now) {
  return runImport(database.url, {
    clock: () => at,
    supporters: {
      env: settings,
      send: (mail) => {
        sent.push(mail.to)

        return Promise.resolve()
      },
    },
    wikipediaOrigin: null,
    write: (line) => lines.push(line),
  })
}

describe('the clean-up of supporter accounts in the import', () => {
  it('mails an unused account and removes an expired sign-up, and logs counts only', async () => {
    await database.db
      .insert(supporters)
      .values({ email: 'oud@example.org', lastVisitOn: '2024-01-01', screenName: 'Oud', screenNameKey: 'oud' })
    await database.db.insert(supporterLoginLinks).values({
      email: 'nieuw@example.org',
      expiresAt: new Date(now.getTime() - 1000),
      screenName: 'Nieuw',
      screenNameKey: 'nieuw',
      tokenHash: 'a'.repeat(64),
    })

    await run(env)

    expect(sent).toEqual(['oud@example.org'])
    expect(await database.db.select().from(supporterLoginLinks)).toEqual([])
    expect(lines).toContain(
      'Supporter accounts: 1 mailed about being unused, 0 closed, 0 mails failed; 1 unconfirmed sign-ups removed',
    )
    expect(lines.join('\n')).not.toMatch(/example\.org|Oud/u)
  })

  it('handles the accounts once a day, in the first run, and retries a failed mail the next day', async () => {
    const hour = 60 * 60 * 1000
    const day = 24 * hour

    await database.db
      .insert(supporters)
      .values({ email: 'oud@example.org', lastVisitOn: '2024-01-01', screenName: 'Oud', screenNameKey: 'oud' })

    const failing = { ...env }

    // The first run of the day: the mail fails.
    await runImport(database.url, {
      clock: () => now,
      supporters: { env: failing, send: () => Promise.reject(new Error('down')) },
      wikipediaOrigin: null,
      write: (line) => lines.push(line),
    })

    // Later the same day the server works again, but the accounts are not handled twice.
    await run(env, new Date(now.getTime() + 2 * hour))

    expect(sent).toEqual([])

    // The sign-ups still go with every run.
    await database.db.insert(supporterLoginLinks).values({
      email: 'nieuw@example.org',
      expiresAt: new Date(now.getTime() + 2 * hour),
      screenName: 'Nieuw',
      screenNameKey: 'nieuw',
      tokenHash: 'c'.repeat(64),
    })
    await run(env, new Date(now.getTime() + 3 * hour))

    expect(await database.db.select().from(supporterLoginLinks)).toEqual([])
    expect(sent).toEqual([])

    // The first run of the next day tries again.
    await run(env, new Date(now.getTime() + day))

    expect(sent).toEqual(['oud@example.org'])
  })
})

describe('a clean-up of personal data that keeps failing (#2863)', () => {
  const mailSettings = {
    ALERT_MAIL_TO: 'eigenaar@example.org',
    MAIL_FROM: 'fansite@example.org',
    SITE_ENV: 'acceptance',
    SMTP_HOST: 'mail.example.org',
    SMTP_PASSWORD: 'zeer-geheim-wachtwoord',
    SMTP_PORT: '465',
    SMTP_USER: 'fansite@example.org',
  }
  let mails: AlertMail[]

  beforeEach(async () => {
    mails = []
    await database.db.delete(importAlerts)
  })

  /** The import of day `day`. Without `SITE_ENV` the clean-up of the accounts fails. */
  function runOnDay(day: number, supporterSettings: Record<string, string> = env, hours = 0) {
    return runImport(database.url, {
      alerts: {
        env: mailSettings,
        send: (mail) => {
          mails.push(mail)

          return Promise.resolve()
        },
      },
      clock: () => new Date(now.getTime() + day * 24 * 60 * 60 * 1000 + hours * 60 * 60 * 1000),
      supporters: { env: supporterSettings, send: () => Promise.resolve() },
      wikipediaOrigin: null,
      write: (line) => lines.push(line),
    })
  }

  it('mails after three days in a row, and once more when the accounts work again', async () => {
    await runOnDay(0, {})
    // A later run of the same day does not count.
    await runOnDay(0, {}, 1)
    await runOnDay(1, {})

    expect(mails).toEqual([])

    await runOnDay(2, {})

    expect(mails.map((mail) => mail.subject)).toEqual([
      expect.stringContaining('Het opruimen van accounts van fans staat stil'),
    ])

    await runOnDay(3)

    expect(mails[1]?.subject).toContain('Het opruimen van accounts van fans werkt weer')
    expect(mails).toHaveLength(2)
  })

  it('does the same for the messages of visitors, with nothing of a message in the mail', async () => {
    await database.pool.query('RENAME TABLE reader_messages TO reader_messages_away')

    try {
      for (let day = 0; day < 3; day++) {
        await runOnDay(day)
      }
    } finally {
      await database.pool.query('RENAME TABLE reader_messages_away TO reader_messages')
    }

    expect(mails).toHaveLength(1)
    expect(mails[0]?.subject).toContain('Het opruimen van berichten van bezoekers staat stil')
    // The code of the database alone.
    expect(mails[0]?.text).toContain('De laatste foutmelding: ER_NO_SUCH_TABLE\n')

    await runOnDay(3)

    expect(mails[1]?.subject).toContain('Het opruimen van berichten van bezoekers werkt weer')
  })
})

describe('the reminders for the Prognose in the import', () => {
  const secret = 'een-geheim-van-minstens-tweeendertig-tekens'
  // Friday 20 November 2026, 11:00 Dutch time; the match is on Saturday 21 November.
  const friday = new Date('2026-11-20T10:00:00Z')

  async function setUp() {
    await database.db.delete(supporterReminders)
    await database.db.delete(matches)
    await database.db
      .insert(clubs)
      .values({ name: 'FC Twente', slug: 'fc-twente' })
      .onDuplicateKeyUpdate({ set: { name: 'FC Twente' } })

    const [club] = await database.db.select().from(clubs)

    await database.db.insert(matches).values({
      clubId: club?.id ?? 0,
      competition: 'Eredivisie',
      home: true,
      kickoffAt: new Date('2026-11-21T15:45:00Z'),
      matchDate: '2026-11-21',
      opponent: 'FC Twente',
      round: 'Speelronde 14',
      season: '2026/27',
      status: 'scheduled',
    })
    await database.db
      .insert(supporters)
      .values({ email: 'aan@example.org', remindByEmail: true, screenName: 'Aan', screenNameKey: 'aan' })
  }

  it('mails a supporter with the reminder on, once, and logs counts only', async () => {
    await setUp()

    const settings = { ...env, FANS_REMINDER_SECRET: secret }

    await run(settings, friday)
    await run(settings, new Date(friday.getTime() + 15 * 60 * 1000))

    expect(sent).toEqual(['aan@example.org'])
    expect(lines).toContain('Reminders: 1 sent, 0 failed')
    expect(lines.join('\n')).not.toMatch(/example\.org|Aan/u)
  })

  it('says in the log, as a warning, that nothing was sent without the secret, and the import goes on', async () => {
    await setUp()

    const code = await run(env, friday)

    expect(sent).toEqual([])
    expect(
      lines.some((line) => line.startsWith('Reminders: warning, not sent:') && line.includes('FANS_REMINDER_SECRET')),
    ).toBe(true)
    expect(code).toBe(0)
  })
})

describe('the closing of the window of the Uitblinker in the import', () => {
  // The match was on Saturday 21 November 2026; its window is over after seven days.
  async function setUp() {
    await database.db.delete(matches)
    await database.db.delete(players)
    await database.db
      .insert(clubs)
      .values({ name: 'FC Twente', slug: 'fc-twente' })
      .onDuplicateKeyUpdate({ set: { name: 'FC Twente' } })

    const [club] = await database.db.select().from(clubs)
    const [match] = await database.db
      .insert(matches)
      .values({
        clubId: club?.id ?? 0,
        competition: 'Eredivisie',
        goalsAgainst: 0,
        goalsFor: 1,
        home: true,
        kickoffAt: new Date('2026-11-21T15:45:00Z'),
        matchDate: '2026-11-21',
        opponent: 'FC Twente',
        round: 'Speelronde 14',
        season: '2026/27',
        status: 'played',
      })
      .$returningId()
    const [player] = await database.db
      .insert(players)
      .values({ searchTerm: 'Speler', season: '2026/27', source: 'selectie', sourceName: 'Test Speler' })
      .$returningId()

    await database.db.insert(matchRecords).values({ matchId: match?.id ?? 0, status: 'klaar' })

    const [appearance] = await database.db
      .insert(matchAppearances)
      .values({
        matchId: match?.id ?? 0,
        ours: true,
        place: 1,
        playerId: player?.id ?? 0,
        sourceName: 'Test Speler',
        starter: true,
      })
      .$returningId()
    const [fan] = await database.db
      .insert(supporters)
      .values({ email: 'aan@example.org', screenName: 'Aan', screenNameKey: 'aan' })
      .$returningId()

    await database.db
      .insert(playerRatings)
      .values({ appearanceId: appearance?.id ?? 0, grade: 8, supporterId: fan?.id ?? 0 })
  }

  it('stores the averages once the window is over, and logs a count only', async () => {
    await setUp()
    await run(env, new Date('2026-11-29T10:00:00Z'))

    const stored = await database.db.select().from(matchPlayerRatings)

    expect(stored.map((row) => [row.source, row.average, row.ratingCount])).toEqual([['fans', '8.00', 1]])
    expect(lines).toContain('Uitblinker: 1 window closed, averages stored')
    expect(lines.join('\n')).not.toMatch(/example\.org|Aan/u)
  })

  it('keeps the window open before that', async () => {
    await setUp()
    await run(env, new Date('2026-11-25T10:00:00Z'))

    expect(await database.db.select().from(matchPlayerRatings)).toEqual([])
  })
})
