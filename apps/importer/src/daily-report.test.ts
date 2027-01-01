import type { TestDatabase } from '@fansite/db/test-database'
import type { Mail } from '@fansite/shared/mail'
import type { AddressInfo } from 'node:net'

import { yesterdayOf } from '@fansite/db/day-figures'
import {
  clubs,
  coachRatings,
  dailyReports,
  fantasyPicks,
  feeds,
  importAlerts,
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
  sources,
  staff,
  supporters,
  supporterStories,
} from '@fansite/db/schema'
import { createTestDatabase } from '@fansite/db/test-database'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import type { DailyReportOptions } from './daily-report.ts'

import { composeReport, runDailyReportCommand, sendDailyReport } from './daily-report.ts'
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
/** A home folder of a fake account, with the folder of the dumps and the processes in it. */
let home: string
let host: NonNullable<DailyReportOptions['host']>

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
    DATABASE_URL: database.url,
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

afterEach(() => {
  rmSync(home, { force: true, recursive: true })
})

beforeEach(async () => {
  mails = []
  asked = []
  goatCounterStatus = 200
  home = mkdtempSync(path.join(tmpdir(), 'fansite-report-'))
  env = { ...env, BACKUP_FOLDER: path.join(home, 'backups') }

  // A process of 0,2 GB, and a quota of 1,9 GB of 10 GB.
  mkdirSync(path.join(home, 'proc', '1'), { recursive: true })
  writeFileSync(path.join(home, 'proc', '1', 'smaps_rollup'), `Pss: ${Math.round(0.2 * 1024 * 1024)} kB\n`)
  host = {
    home,
    proc: path.join(home, 'proc'),
    run: () => Promise.resolve(`  /dev/sda1 ${Math.round(1.9 * 1024 * 1024)} ${10 * 1024 * 1024} 0 0\n`),
    uid: process.getuid!(),
  }

  for (const table of [
    dailyReports,
    importAlerts,
    feeds,
    sources,
    importRuns,
    quizEntries,
    quizzes,
    readerMessages,
    staff,
    matches,
    supporters,
  ]) {
    await database.db.delete(table)
  }

  await database.db.delete(players)
})

const send: NonNullable<DailyReportOptions['send']> = (mail) => {
  mails.push(mail)

  return Promise.resolve()
}

const step = (now = morning, settings: Record<string, string> = env) =>
  sendDailyReport(database.db, now, { env: settings, host, send })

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
      host,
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

const line = (text: string | undefined, name: string) => text?.split('\n').find((row) => row.startsWith(`${name}:`))

/** A dump of the database of the test, as the nightly run names it, unless `mark` is empty. */
function addDump(stamp: string, { bytes = 4 * 1024 * 1024, mark = '-nightly' } = {}) {
  const folder = env['BACKUP_FOLDER']!
  const name = new URL(database.url).pathname.slice(1)

  mkdirSync(folder, { recursive: true })
  writeFileSync(path.join(folder, `${name}-${stamp}${mark}.sql.gz`), Buffer.alloc(bytes))
}

async function addSource(name: string, enabled = true) {
  const [source] = await database.db
    .insert(sources)
    .values({ domain: `${name.toLowerCase()}.example.org`, enabled, kind: 'news', name })
    .$returningId()
  const [feed] = await database.db
    .insert(feeds)
    .values({ sourceId: source!.id, url: `https://${name.toLowerCase()}.example.org/feed` })
    .$returningId()

  return feed!.id
}

const fail = (subject: string, since: string) =>
  database.db
    .insert(importAlerts)
    .values({ failingSince: new Date(since), failuresInARow: 1, lastError: 'geheime foutmelding', subject })

describe('the server in the report', () => {
  it('names the memory, the storage, the dump of the night and the runs of the day', async () => {
    addDump('2026-12-30T024700Z')
    addDump('2026-12-31T024700Z')
    // A dump that a stopped run left, and one of another database, do not count.
    writeFileSync(`${env['BACKUP_FOLDER']}/anders-2026-12-31T050000Z-nightly.sql.gz`, '')
    await database.db
      .insert(importRuns)
      .values([
        { startedAt: new Date('2026-12-29T23:00:00Z') },
        { startedAt: new Date('2026-12-30T22:45:00Z') },
        { lockTaken: true, startedAt: inDay },
        { startedAt: dayBefore },
        { startedAt: new Date('2026-12-30T23:00:00Z') },
      ])

    await step()

    expect(mails[0]?.text).toContain(
      'SERVER\nGeheugen: 0,2 van 3 GB (7%)\nOpslag: 1,9 van 10 GB (19%)\nBack-up: vannacht om 03:47 gelukt, 4 MB\nImport: 2 runs, alles gelukt',
    )
  })

  it.each([
    ['2026-12-28T024700Z', 'Back-up: de nieuwste is van maandag 28 december, 4 MB'],
    ['2026-12-30T220000Z', 'Back-up: de nieuwste is van woensdag 30 december, 4 MB'],
    ['2026-12-30T230000Z', 'Back-up: vannacht om 00:00 gelukt, 4 MB'],
  ])('says whether the nightly dump of %s is the one of last night', async (stamp, expected) => {
    addDump(stamp)

    await step()

    expect(line(mails[0]?.text, 'Back-up')).toBe(expected)
  })

  it('names a dump of later in the day, and a small one in KB', async () => {
    addDump('2026-12-31T090000Z', { bytes: 2048 })

    await step(new Date('2026-12-31T10:00:00Z'))

    expect(line(mails[0]?.text, 'Back-up')).toBe('Back-up: vandaag om 10:00 gelukt, 2 KB')
  })

  it('leaves out a later dump of a deploy, an import or by hand', async () => {
    addDump('2026-12-28T024700Z')
    addDump('2026-12-31T031100Z', { mark: '' })

    await step()

    expect(line(mails[0]?.text, 'Back-up')).toBe('Back-up: de nieuwste is van maandag 28 december, 4 MB')
  })

  it('says so when there is no nightly dump', async () => {
    addDump('2026-12-31T031100Z', { mark: '' })

    await step()

    expect(line(mails[0]?.text, 'Back-up')).toBe('Back-up: er is geen nachtelijke dump')
  })

  it('names each import that fails now, since when, without the error', async () => {
    const feed = await addSource('Testkrant')
    const off = await addSource('Uitgezet', false)

    await fail(`feed:${feed}`, '2026-12-29T12:00:00Z')
    await fail('matches:2026/27', '2026-12-30T23:30:00Z')
    await fail('backup', '2026-12-31T02:47:00Z')
    // Nobody reads these any more.
    await fail(`feed:${off}`, '2026-12-01T12:00:00Z')
    await fail('matches:2025/26', '2026-06-01T12:00:00Z')

    await step()

    expect(mails[0]?.text).toContain(
      'Import: 0 runs, 3 onderdelen mislukt\n• De feed van Testkrant, sinds 29 december\n• De import van de wedstrijden 2026/27, sinds 31 december\n• De back-up van de database, sinds 31 december\n',
    )
    expect(mails[0]?.text).not.toMatch(/geheime|Uitgezet|2025\/26/u)
  })

  it('names a source with two failing feeds once, since the first of them failed', async () => {
    const first = await addSource('Testkrant')
    const [source] = await database.db.select().from(sources)
    const [second] = await database.db
      .insert(feeds)
      .values({ sourceId: source!.id, url: 'https://testkrant.example.org/tweede' })
      .$returningId()

    await fail(`feed:${first}`, '2026-12-30T12:00:00Z')
    await fail(`feed:${second!.id}`, '2026-12-28T12:00:00Z')

    await step()

    expect(line(mails[0]?.text, 'Import')).toBe('Import: 0 runs, 1 onderdeel mislukt')
    expect(mails[0]?.text?.match(/• De feed van Testkrant, sinds .*/gu)).toEqual([
      '• De feed van Testkrant, sinds 28 december',
    ])
  })

  it('says so when the import can not be told', () => {
    const figures = {
      fans: {
        accounts: 0,
        newAccounts: 0,
        picks: 0,
        predictions: 0,
        quizEntries: 0,
        raters: 0,
        ratings: 0,
        stories: 0,
        storiesWaiting: 0,
      },
      messages: { contact: 0, help: 0, open: 0 },
    }
    const server = { backup: null, imports: undefined, memory: undefined, storage: undefined }
    const { text } = composeReport('2026-12-30', figures, undefined, { now: morning, server }, 'local')

    expect(line(text, 'Import')).toBe('Import: niet te bepalen')
  })

  it('counts one part and one run in the singular', async () => {
    await database.db.insert(importRuns).values({ startedAt: inDay })
    await fail('clean-up:supporters', '2026-12-30T12:00:00Z')

    await step()

    expect(line(mails[0]?.text, 'Import')).toBe('Import: 1 run, 1 onderdeel mislukt')
    expect(mails[0]?.text).toContain('• Het opruimen van accounts van fans, sinds 30 december')
  })

  it('sends the rest when a figure can not be told, and says which', async () => {
    host = { home, proc: path.join(home, 'nergens'), run: () => Promise.resolve(''), uid: 0 }
    const settings = { ...env, BACKUP_FOLDER: '' }

    await step(morning, settings)

    expect(mails[0]?.text).toContain('Aanmeldingen: +0 = 0')
    expect(mails[0]?.text).toContain(
      'Geheugen: niet te meten\nOpslag: niet te meten\nBack-up: niet te bepalen\nImport: 0 runs, alles gelukt',
    )
  })

  it('keeps paths, the host and the database out of the mail and the log', async () => {
    addDump('2026-12-31T024700Z')

    const lines = await step()
    const all = `${lines.join('\n')}\n${mails[0]?.text}`

    for (const secret of [home, 'proc', 'mysql:', new URL(database.url).pathname.slice(1)]) {
      expect(all).not.toContain(secret)
    }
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

    expect(await run({ env, host, send: () => Promise.reject(new Error('down')) })).toBe(0)
    expect(lines).toContain('Daily report: warning, not sent (Error)')
    expect(await run({ env, host, send })).toBe(0)
    expect(lines).toContain('Daily report of 2026-12-30: sent')
    expect(mails).toHaveLength(1)
  })

  it('sends the report of yesterday at once with the command, and leaves the morning as it is', async () => {
    const lines: string[] = []
    const command = (settings: Record<string, string>) =>
      runDailyReportCommand(database.url, {
        env: settings,
        host,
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
