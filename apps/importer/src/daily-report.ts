// The daily report to the owner (#3029): the fans, the messages and the visitors of the day
// before, and the server, the back-up and the import (#3031), in one mail. A step of the run
// that cron starts every quarter of an hour: the first run from 07:00 Dutch time sends it.
// `import.mjs --daily-report` sends the report of yesterday at once. The mail holds counts,
// paths of public pages, times and names of sources, and the lines for the log hold no more
// than that either.
import type { Database } from '@fansite/db/client'
import type { Usage } from '@fansite/shared/host-usage'
import type { Mail } from '@fansite/shared/mail'
import type { MailBlock } from '@fansite/shared/mail-frame'

import { connect } from '@fansite/db/client'
import { problemCode } from '@fansite/db/doubtful-mail'
import { dailyReports } from '@fansite/db/schema'
import { amsterdamTime } from '@fansite/db/send-reminders'
import { sendMail } from '@fansite/shared/mail'
import { readMailEnv } from '@fansite/shared/mail-env'
import { frameMail } from '@fansite/shared/mail-frame'
import { readGoatCounterReadEnv, readReportRecipient } from '@fansite/shared/report-env'
import { environmentNames } from '@fansite/shared/site-env'
import { formatTime } from '@fansite/shared/time'
import { eq } from 'drizzle-orm'

import type { Period, ReportFigures } from './daily-report-figures.ts'
import type { Host, ServerFigures } from './daily-report-server.ts'
import type { Visits } from './goatcounter.ts'

import { countFigures } from './daily-report-figures.ts'
import { readServer } from './daily-report-server.ts'
import { GoatCounterError, readVisits } from './goatcounter.ts'

/** The Dutch hour from which the report of the day before goes out. */
export const reportHour = 7

export const dailyReportUsage = 'Use --daily-report alone to send the daily report of yesterday now.'

export type DailyReportOptions = {
  env?: Record<string, string | undefined>
  host?: Host
  /** Sends a mail. A test gives a fake one, so nothing real is sent. */
  send?: (mail: Mail) => Promise<void>
}

const hour = 60 * 60 * 1000

/** The moment a Dutch day starts, in summer and in winter time. */
function midnight(date: string) {
  const utc = Date.parse(`${date}T00:00:00Z`)

  // The Netherlands is one or two hours ahead, and the clock changes after midnight.
  return [1, 2]
    .map((ahead) => new Date(utc - ahead * hour))
    .find((moment) => {
      const local = amsterdamTime(moment)

      return local.date === date && local.hour === 0
    })!
}

const shift = (date: string, days: number) =>
  new Date(Date.parse(`${date}T12:00:00Z`) + days * 24 * hour).toISOString().slice(0, 10)

/** The Dutch date before the one of `now`, and the moments it lasts from and to. */
export function yesterdayOf(now: Date): Period & { date: string } {
  const today = amsterdamTime(now).date
  const date = shift(today, -1)

  return { date, end: midnight(today), start: midnight(date) }
}

const number = new Intl.NumberFormat('nl-NL')
const fraction = new Intl.NumberFormat('nl-NL', { maximumFractionDigits: 1 })

const dayName = new Intl.DateTimeFormat('nl-NL', { day: 'numeric', month: 'long', timeZone: 'UTC', weekday: 'long' })
const shortDayName = new Intl.DateTimeFormat('nl-NL', { day: 'numeric', month: 'long', timeZone: 'UTC' })

/** The Dutch date of a moment, as a day that the formats above read. */
const dutchDay = (moment: Date) => new Date(`${amsterdamTime(moment).date}T12:00:00Z`)

/** A part of the mail: a heading and its lines. */
type Section = { bullets?: string[]; heading: string; lines: string[] }

/** The mail about one day, without the recipient. */
export function composeReport(
  date: string,
  figures: ReportFigures,
  visits: undefined | Visits,
  { now, server }: { now: Date; server: ServerFigures },
  siteEnv: keyof typeof environmentNames,
): Omit<Mail, 'to'> {
  const sections = [fansSection(figures), messagesSection(figures), visitsSection(visits), serverSection(server, now)]
  const environment = environmentNames[siteEnv]

  return frameMail({
    blocks: sections.flatMap(({ bullets, heading, lines }): MailBlock[] => [
      { text: heading, type: 'heading' },
      { ...(bullets === undefined ? {} : { bullets }), text: lines.join('\n'), type: 'paragraph' },
    ]),
    environment: siteEnv,
    environmentLine: false,
    subject: `[${environment.charAt(0).toUpperCase()}${environment.slice(1)}] Dagrapport van ${dayName.format(new Date(`${date}T12:00:00Z`))}`,
  })
}

function fansSection({ fans }: ReportFigures): Section {
  const n = number.format

  return {
    heading: 'Fans',
    lines: [
      `Aanmeldingen: +${n(fans.newAccounts)} = ${n(fans.accounts)}`,
      `Foarsizzing: ${n(fans.predictions)}`,
      `Útblinker: ${n(fans.raters)} (${n(fans.ratings)} ${fans.ratings === 1 ? 'cijfer' : 'cijfers'})`,
      `Fjouwer: ${n(fans.picks)}`,
      `Fankwis: ${n(fans.quizEntries)}`,
      `Fan ’e tribune: ${n(fans.stories)} (${n(fans.storiesWaiting)} ${fans.storiesWaiting === 1 ? 'wacht' : 'wachten'} op redactie)`,
    ],
  }
}

/**
 * Collects the figures of the day before `now` and mails them. It throws when the database or
 * the mail fails. Without GoatCounter the mail goes all the same, and `without` says why.
 */
async function mailReport(
  db: Database,
  now: Date,
  to: string,
  { env = process.env, host, send = (mail) => sendMail(mail, env) }: DailyReportOptions,
) {
  const { SITE_ENV } = readMailEnv(env)
  const day = yesterdayOf(now)
  const figures = await countFigures(db, day)
  let visits: undefined | Visits
  let without: string | undefined

  try {
    visits = await readVisits(readGoatCounterReadEnv(env), day.start, day.end)
  } catch (error) {
    // The error of the settings names the variables and holds no value (see `parseEnv`).
    without =
      error instanceof GoatCounterError
        ? error.message
        : 'GOATCOUNTER_URL or GOATCOUNTER_READ_TOKEN is missing or wrong'
  }

  const server = await readServer(db, { day, env, now, ...(host === undefined ? {} : { host }) })

  await send({ ...composeReport(day.date, figures, visits, { now, server }, SITE_ENV), to })

  return { date: day.date, without }
}

function messagesSection({ messages }: ReportFigures): Section {
  return {
    heading: 'Berichten',
    lines: [
      `Help mee: ${number.format(messages.help)}`,
      `Contact: ${number.format(messages.contact)}`,
      `Nog niet afgehandeld: ${number.format(messages.open)}`,
    ],
  }
}

/** "0,2 van 3 GB (7%)". */
function usageText(usage: undefined | Usage) {
  if (usage === undefined) return 'niet te meten'

  const gigabytes = (bytes: number) => fraction.format(bytes / 1024 ** 3)

  return `${gigabytes(usage.used)} van ${gigabytes(usage.limit)} GB (${Math.round((usage.used / usage.limit) * 100)}%)`
}

/** `visits` is nothing when GoatCounter could not be read. */
function visitsSection(visits: undefined | Visits): Section {
  if (visits === undefined) {
    return { heading: 'Bezoek', lines: ['De cijfers van GoatCounter waren niet op te halen.'] }
  }

  const pages = visits.pages.map(({ count, path }) => `${path} (${number.format(count)})`)
  const visitors = `Bezoekers: ${number.format(visits.visitors)}`

  return pages.length === 0
    ? { heading: 'Bezoek', lines: [visitors, 'Meest bekeken: geen'] }
    : { bullets: pages, heading: 'Bezoek', lines: [visitors, 'Meest bekeken:'] }
}

const sizeText = (bytes: number) =>
  bytes < 1024 ** 2
    ? `${number.format(Math.max(1, Math.round(bytes / 1024)))} KB`
    : `${fraction.format(bytes / 1024 ** 2)} MB`

/**
 * The newest nightly dump is the one of last night when it was made today, Dutch time. The
 * dumps of a deploy or an import are not counted (see `latestNightlyDump`).
 */
function backupText(backup: ServerFigures['backup'] | undefined, now: Date) {
  if (backup === undefined) return 'niet te bepalen'
  if (backup === null) return 'er is geen nachtelijke dump'

  const { bytes, takenAt } = backup

  if (amsterdamTime(takenAt).date !== amsterdamTime(now).date) {
    return `de nieuwste is van ${dayName.format(dutchDay(takenAt))}, ${sizeText(bytes)}`
  }

  const when = amsterdamTime(takenAt).hour < reportHour ? 'vannacht' : 'vandaag'

  return `${when} om ${formatTime(takenAt)} gelukt, ${sizeText(bytes)}`
}

function serverSection({ backup, imports, memory, storage }: ServerFigures, now: Date): Section {
  const lines = [
    `Geheugen: ${usageText(memory)}`,
    `Opslag: ${usageText(storage)}`,
    `Back-up: ${backupText(backup, now)}`,
  ]

  if (imports === undefined) {
    return { heading: 'Server', lines: [...lines, 'Import: niet te bepalen'] }
  }

  const { failing, runs } = imports
  const outcome =
    failing.length === 0
      ? 'alles gelukt'
      : `${number.format(failing.length)} ${failing.length === 1 ? 'onderdeel' : 'onderdelen'} mislukt`
  const section = {
    heading: 'Server',
    lines: [...lines, `Import: ${number.format(runs)} ${runs === 1 ? 'run' : 'runs'}, ${outcome}`],
  }

  return failing.length === 0
    ? section
    : {
        ...section,
        bullets: failing.map(({ label, since }) => `${label}, sinds ${shortDayName.format(dutchDay(since))}`),
      }
}

const sentLine = ({ date, without }: { date: string; without: string | undefined }) =>
  `Daily report of ${date}: sent${without === undefined ? '' : `, without the visitors (${without})`}`

/**
 * `--daily-report`: sends the report of yesterday now, also when it went out already, and
 * leaves the report of the morning as it is. Gives the exit code.
 */
export async function runDailyReportCommand(
  databaseUrl: string,
  {
    now = new Date(),
    write = console.log,
    ...options
  }: DailyReportOptions & { now?: Date; write?: (line: string) => void } = {},
): Promise<number> {
  const { close, db } = connect(databaseUrl)

  try {
    let to: string | undefined

    try {
      to = readReportRecipient(options.env)
      readMailEnv(options.env)
    } catch (error) {
      // The errors of the settings name the variables and hold no value (see `parseEnv`).
      write(`Daily report: not sent: ${(error as Error).message}`)

      return 1
    }

    if (to === undefined) {
      write('Daily report: not sent, REPORT_MAIL_TO is not set.')

      return 1
    }

    write(sentLine(await mailReport(db, now, to, options)))

    return 0
  } catch (error) {
    write(failureLine(error))

    return 1
  } finally {
    await close()
  }
}

/**
 * The step of the run: sends the report of yesterday when it is 07:00 or later, somebody gets
 * it and no run sent it yet. A day that no run sent is not caught up. It gives the lines for
 * the log and never throws. The report counts as sent after the sending: a run that stops in
 * between sends it once more, which we choose over losing it.
 */
export async function sendDailyReport(db: Database, now: Date, options: DailyReportOptions = {}): Promise<string[]> {
  let to: string | undefined

  try {
    to = readReportRecipient(options.env)
  } catch (error) {
    // The error of the settings names the variable and holds no value (see `parseEnv`).
    return [`Daily report: warning, not sent: ${(error as Error).message.replaceAll('\n', ' ')}`]
  }

  try {
    if (to === undefined || amsterdamTime(now).hour < reportHour) {
      return []
    }

    const { date } = yesterdayOf(now)
    const [known] = await db.select().from(dailyReports).where(eq(dailyReports.day, date))

    if (known !== undefined) {
      return []
    }

    const report = await mailReport(db, now, to, options)

    await db.insert(dailyReports).values({ day: date, sentAt: now })

    return [sentLine(report)]
  } catch (error) {
    return [failureLine(error)]
  }
}

/** Why there is no report, without anything that came with the error but its code. */
function failureLine(error: unknown) {
  return `Daily report: warning, not sent (${problemCode(error)})`
}
