import type { TestDatabase } from '@fansite/db/test-database'
import type { Mail } from '@fansite/shared/mail'
import type { AddressInfo } from 'node:net'

import {
  clubs,
  coachRatings,
  dailyReports,
  fantasyPicks,
  importRuns,
  matchAppearances,
  matches,
  matchRecords,
  playerRatings,
  players,
  predictions,
  quizEntries,
  quizzes,
  readerMessages,
  staff,
  supporters,
  supporterStories,
} from '@fansite/db/schema'
import { createTestDatabase } from '@fansite/db/test-database'
import { createServer } from 'node:http'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import type { DailyReportOptions } from './daily-report.ts'

import { runDailyReportCommand, sendDailyReport, yesterdayOf } from './daily-report.ts'
import { runImport } from './import-feeds.ts'

// Thursday 31 December 2026, 07:00 Dutch time: the report is about Wednesday 30 December.
const morning = new Date('2026-12-31T06:00:00Z')
const inDay = new Date('2026-12-30T12:00:00Z')
const dayBefore = new Date('2026-12-29T12:00:00Z')

let database: TestDatabase
let mails: Mail[]
let asked: { authorization: string | undefined; url: URL }[]
let goatCounterStatus: number
let goatCounter: ReturnType<typeof createServer>
let env: Record<string, string>

beforeAll(async () => {
  database = await createTestDatabase()
  goatCounter = createServer((request, response) => {
    const url = new URL(request.url ?? '/', 'http://localhost')

    asked.push({ authorization: request.headers.authorization, url })
    response.writeHead(goatCounterStatus, { 'Content-Type': 'application/json' })
    response.end(
      JSON.stringify(
        url.pathname === '/api/v0/stats/total'
          ? { total: 216, total_events: 2 }
          : {
              hits: [
                { count: 18, event: false, path: '/spelers' },
                { count: 96, event: false, path: '/' },
                { count: 500, event: true, path: 'klik' },
                { count: 400, event: false, path: '/zoek/jan%40example.org' },
                { count: 300, event: false, path: 'jan@example.org' },
                { count: 41, event: false, path: '/wedstrijden' },
                { count: 2, event: false, path: '/nieuws' },
              ],
            },
      ),
    )
  })
  await new Promise<void>((resolve) => goatCounter.listen(0, '127.0.0.1', resolve))
  env = {
    GOATCOUNTER_READ_TOKEN: 'leessleutel',
    GOATCOUNTER_URL: `http://127.0.0.1:${(goatCounter.address() as AddressInfo).port}`,
    REPORT_MAIL_TO: 'eigenaar@example.org',
    SITE_ENV: 'local',
  }
})

afterAll(async () => {
  goatCounter?.close()
  await database?.drop()
})

beforeEach(async () => {
  mails = []
  asked = []
  goatCounterStatus = 200

  for (const table of [dailyReports, importRuns, quizEntries, quizzes, readerMessages, staff, matches, supporters]) {
    await database.db.delete(table)
  }

  await database.db.delete(players)
})

const send: NonNullable<DailyReportOptions['send']> = (mail) => {
  mails.push(mail)

  return Promise.resolve()
}

const step = (now = morning, settings: Record<string, string> = env) =>
  sendDailyReport(database.db, now, { env: settings, send })

async function addFan(name: string, createdAt: Date) {
  const [fan] = await database.db
    .insert(supporters)
    .values({ createdAt, email: `${name.toLowerCase()}@example.org`, screenName: name, screenNameKey: name })
    .$returningId()

  return fan!.id
}

/** Two fans who did one of each on the day, and something the day before that stays out. */
async function fill() {
  const tjalle = await addFan('Tjalle99', inDay)
  const sytske = await addFan('Sytske', dayBefore)

  await database.db
    .insert(clubs)
    .values({ name: 'FC Twente', slug: 'fc-twente' })
    .onDuplicateKeyUpdate({ set: { name: 'FC Twente' } })

  const [club] = await database.db.select().from(clubs)
  const [match] = await database.db
    .insert(matches)
    .values({
      clubId: club!.id,
      competition: 'Eredivisie',
      goalsAgainst: 0,
      goalsFor: 1,
      home: true,
      kickoffAt: new Date('2026-12-20T13:30:00Z'),
      matchDate: '2026-12-20',
      opponent: 'FC Twente',
      round: 'Speelronde 17',
      season: '2026/27',
      status: 'played',
    })
    .$returningId()
  const matchId = match!.id
  const [player] = await database.db
    .insert(players)
    .values({ searchTerm: 'Speler', season: '2026/27', source: 'selectie', sourceName: 'Test Speler' })
    .$returningId()
  const playerId = player!.id

  await database.db.insert(matchRecords).values({ matchId, status: 'klaar' })

  const [appearance] = await database.db
    .insert(matchAppearances)
    .values({ matchId, ours: true, place: 1, playerId, sourceName: 'Test Speler', starter: true })
    .$returningId()
  const [coach] = await database.db
    .insert(staff)
    .values({ name: 'Test Trainer', role: 'coach', startDate: '2026-07-01', startPrecision: 'day' })
    .$returningId()
  const [quiz] = await database.db
    .insert(quizzes)
    .values({ month: 12, source: 'redactie', status: 'published', year: 2026 })
    .$returningId()

  await database.db.insert(predictions).values(
    [
      { createdAt: inDay, supporterId: tjalle },
      { createdAt: dayBefore, supporterId: sytske },
    ].map((row) => ({ ...row, fullTimeAway: 0, fullTimeHome: 1, halftimeAway: 0, halftimeHome: 0, matchId })),
  )
  await database.db.insert(fantasyPicks).values({
    createdAt: inDay,
    matchId,
    player1Id: playerId,
    player2Id: playerId,
    player3Id: playerId,
    player4Id: playerId,
    supporterId: tjalle,
  })
  await database.db.insert(quizEntries).values({
    answers: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    quizId: quiz!.id,
    score: 7,
    submittedAt: inDay,
    supporterId: sytske,
  })
  await database.db.insert(playerRatings).values({
    appearanceId: appearance!.id,
    createdAt: inDay,
    grade: 8,
    supporterId: tjalle,
  })
  await database.db
    .insert(coachRatings)
    .values({ createdAt: inDay, grade: 7, matchId, staffId: coach!.id, supporterId: tjalle })
  await database.db
    .insert(supporterStories)
    .values({ matchId, submittedAt: inDay, supporterId: tjalle, text: 'Een geheim stukje' })
  await database.db
    .insert(supporterStories)
    .values({ matchId, status: 'approved', submittedAt: dayBefore, supporterId: sytske, text: 'Ouder stukje' })
  await database.db.insert(readerMessages).values([
    { email: 'bezoeker@example.org', form: 'help', message: 'Een geheim bericht', name: 'Bauke', sentAt: inDay },
    { form: 'contact', handledAt: dayBefore, message: 'Oud', sentAt: dayBefore },
    { form: 'contact', message: 'Ook oud', sentAt: dayBefore },
  ])
}

describe('the daily report', () => {
  it('mails the counts of the day before, with no personal data', async () => {
    await fill()

    expect(await step()).toEqual(['Daily report of 2026-12-30: sent'])
    expect(mails).toHaveLength(1)
    expect(mails[0]?.to).toBe('eigenaar@example.org')
    expect(mails[0]?.subject).toBe('[Lokaal] Dagrapport van woensdag 30 december')

    for (const line of [
      'FANS',
      'Aanmeldingen: +1 = 2',
      'Foarsizzing: 1',
      'Útblinker: 1 (2 cijfers)',
      'Fjouwer: 1',
      'Fankwis: 1',
      'Fan ’e tribune: 1 (1 wacht op redactie)',
      'BERICHTEN',
      'Help mee: 1',
      'Contact: 0',
      'Nog niet afgehandeld: 2',
      'BEZOEK',
      'Bezoekers: 214',
      'Meest bekeken:\n• / (96)\n• /wedstrijden (41)\n• /spelers (18)\n',
    ]) {
      expect(mails[0]?.text).toContain(line)
    }

    for (const personal of [/tjalle/iu, /sytske/iu, /bauke/iu, /geheim/iu, /stukje\b/u, /@|%40/u]) {
      expect(mails[0]?.text).not.toMatch(personal)
      expect(mails[0]?.html?.replaceAll(/@media|cid:schild@fansite/gu, '')).not.toMatch(personal)
    }
  })

  it('asks GoatCounter for the hours of that day, with the key that reads', async () => {
    await step()

    expect(asked.map(({ authorization, url }) => [authorization, url.pathname, url.search])).toEqual([
      ['Bearer leessleutel', '/api/v0/stats/total', '?end=2026-12-30T22%3A59%3A59Z&start=2026-12-29T23%3A00%3A00Z'],
      [
        'Bearer leessleutel',
        '/api/v0/stats/hits',
        '?end=2026-12-30T22%3A59%3A59Z&start=2026-12-29T23%3A00%3A00Z&limit=100',
      ],
    ])
  })

  it('also mails a day with nothing but zeros', async () => {
    await step()

    expect(mails[0]?.text).toContain('Aanmeldingen: +0 = 0')
    expect(mails[0]?.text).toContain('Útblinker: 0 (0 cijfers)')
  })

  it('waits until 07:00 Dutch time, in winter and in summer', async () => {
    expect(await step(new Date('2026-12-31T05:59:59Z'))).toEqual([])
    expect(await step(new Date('2027-06-15T04:59:59Z'))).toEqual([])
    expect(mails).toEqual([])

    await step(new Date('2027-06-15T05:00:00Z'))

    expect(mails[0]?.subject).toContain('maandag 14 juni')
  })

  it('sends one mail a day, and the next one the next day', async () => {
    await step()

    expect(await step(new Date('2026-12-31T06:15:00Z'))).toEqual([])
    expect(await step(new Date('2026-12-31T22:00:00Z'))).toEqual([])
    expect(mails).toHaveLength(1)

    await step(new Date('2027-01-01T06:00:00Z'))

    expect(mails).toHaveLength(2)
  })

  it('tries again after a mail that failed, and never catches up a day', async () => {
    const lines = await sendDailyReport(database.db, morning, {
      env,
      send: () => Promise.reject(Object.assign(new Error('no, eigenaar@example.org'), { code: 'EAUTH' })),
    })

    expect(lines).toEqual(['Daily report: warning, not sent (EAUTH)'])

    await step(new Date('2027-01-01T06:00:00Z'))

    expect(mails.map((mail) => mail.subject)).toEqual(['[Lokaal] Dagrapport van donderdag 31 december'])
  })

  it('sends nothing without REPORT_MAIL_TO, and says so for a wrong one without the value', async () => {
    expect(await step(morning, { SITE_ENV: 'local' })).toEqual([])
    expect(await step(morning, { ...env, REPORT_MAIL_TO: '' })).toEqual([])

    const [line] = await step(morning, { ...env, REPORT_MAIL_TO: 'geen-adres' })

    expect(line).toContain('REPORT_MAIL_TO')
    expect(line).not.toContain('geen-adres')
    expect(mails).toEqual([])
  })

  it.each([
    ['without the settings', { GOATCOUNTER_READ_TOKEN: '' }, 200, 'GOATCOUNTER_READ_TOKEN is missing or wrong'],
    ['with a wrong address', { GOATCOUNTER_URL: 'ftp://elders' }, 200, 'missing or wrong'],
    ['when GoatCounter refuses', {}, 401, 'GoatCounter answered 401'],
    ['when GoatCounter is not there', { GOATCOUNTER_URL: 'http://127.0.0.1:1' }, 200, 'GoatCounter did not answer'],
  ])('mails without the visitors %s', async (_, settings, status, why) => {
    goatCounterStatus = status

    const [line] = await step(morning, { ...env, ...settings })

    expect(line).toContain('Daily report of 2026-12-30: sent, without the visitors')
    expect(line).toContain(why)
    expect(line).not.toContain('leessleutel')
    expect(mails[0]?.text).toContain('De cijfers van GoatCounter waren niet op te halen.')
    expect(mails[0]?.text).toContain('Aanmeldingen: +0 = 0')
  })
})

describe('the day of the report', () => {
  it.each([
    ['a winter day', '2026-12-31T06:00:00Z', '2026-12-29T23:00:00.000Z', '2026-12-30T23:00:00.000Z'],
    ['a summer day', '2027-06-15T05:00:00Z', '2027-06-13T22:00:00.000Z', '2027-06-14T22:00:00.000Z'],
    ['the day the clock goes forward', '2027-03-29T05:00:00Z', '2027-03-27T23:00:00.000Z', '2027-03-28T22:00:00.000Z'],
    ['the day the clock goes back', '2027-11-01T06:00:00Z', '2027-10-30T22:00:00.000Z', '2027-10-31T23:00:00.000Z'],
  ])('runs from midnight to midnight in the Netherlands on %s', (_, now, start, end) => {
    const day = yesterdayOf(new Date(now))

    expect([day.start.toISOString(), day.end.toISOString()]).toEqual([start, end])
  })

  it('counts the first moment of the day and not the first of the next', async () => {
    await addFan('Begin', new Date('2026-12-29T23:00:00Z'))
    await addFan('Eind', new Date('2026-12-30T23:00:00Z'))
    await addFan('Ervoor', new Date('2026-12-29T22:59:59Z'))

    await step()

    expect(mails[0]?.text).toContain('Aanmeldingen: +1 = 3')
  })
})

describe('the step in the import and the command', () => {
  it('sends the report in a run of the import, and a failure does not fail the run', async () => {
    const lines: string[] = []
    const run = (options: DailyReportOptions) =>
      runImport(database.url, {
        clock: () => morning,
        dailyReport: options,
        wikipediaOrigin: null,
        write: (line) => lines.push(line),
      })

    expect(await run({ env, send: () => Promise.reject(new Error('down')) })).toBe(0)
    expect(lines).toContain('Daily report: warning, not sent (Error)')
    expect(await run({ env, send })).toBe(0)
    expect(lines).toContain('Daily report of 2026-12-30: sent')
    expect(mails).toHaveLength(1)
  })

  it('sends the report of yesterday at once with the command, and leaves the morning as it is', async () => {
    const lines: string[] = []
    const command = (settings: Record<string, string>) =>
      runDailyReportCommand(database.url, {
        env: settings,
        now: new Date('2026-12-31T01:00:00Z'),
        send,
        write: (line) => lines.push(line),
      })

    await step()

    expect(await command(env)).toBe(0)
    expect(mails).toHaveLength(2)
    expect(await database.db.select().from(dailyReports)).toHaveLength(1)

    expect(await command({ ...env, REPORT_MAIL_TO: 'geen-adres' })).toBe(1)
    expect(lines.at(-1)).toContain('REPORT_MAIL_TO')
    expect(await command({ ...env, SITE_ENV: 'production' })).toBe(1)
    expect(lines.at(-1)).toContain('SMTP_HOST')
    expect(lines.join('\n')).not.toContain('geen-adres')
    expect(mails).toHaveLength(2)

    expect(await command({ SITE_ENV: 'local' })).toBe(1)
    expect(lines.at(-1)).toBe('Daily report: not sent, REPORT_MAIL_TO is not set.')
  })
})
