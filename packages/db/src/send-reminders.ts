import type { Mail } from '@fansite/shared/mail'

import { contactEmail } from '@fansite/shared/contact-email'
import { parseEnv } from '@fansite/shared/env'
import { readReminderSecret, readReminderSettings } from '@fansite/shared/fans-env'
import { sendMail } from '@fansite/shared/mail'
import { frameMail } from '@fansite/shared/mail-frame'
import { makeReminderCode } from '@fansite/shared/reminder-code'
import { siteEnvSchema, siteOrigins } from '@fansite/shared/site-env'
import { formatTime } from '@fansite/shared/time'
import { and, count, eq, inArray, isNull, lt } from 'drizzle-orm'

import type { Database } from './client.ts'
import type { PredictionMatch } from './prediction-matches.ts'

import { isOpen, predictionMatches } from './prediction-matches.ts'
import { matches, predictions, supporterReminders, supporters } from './schema.ts'

// The reminder by e-mail for the game Foarsizzing (issue 1461), a step of the run that cron
// starts every quarter of an hour. On the day before a match, from the reminder hour on, it
// mails the supporters who turned the reminder on and did not predict that match yet. It
// reminds of each open match (`upcoming` of `predictionMatches`, issue 1908), and only while
// its form is open.

const timeZone = 'Europe/Amsterdam'
const day = 24 * 60 * 60 * 1000

/** After this many failed mails in a row a run stops sending: the mail server is silent. */
export const failuresInARow = 3

/** How long the record of a sent reminder is kept after the kick-off of its match. */
export const keepRecordDays = 30

export type RemindersOptions = {
  /** The environment variables: the reminder settings, SITE_ENV and the mailbox settings. */
  env?: Record<string, string | undefined>
  /** Sends a mail. A test gives a fake one, so nothing real is sent. */
  send?: (mail: Mail) => Promise<void>
}

export type RemindersReport = {
  /** The mails that could not be sent. */
  failed: number
  /** Whether the limit of this run was reached while supporters were still waiting. */
  limited: boolean
  /** The mails that were sent. */
  sent: number
}

/** The Dutch date as `YYYY-MM-DD` and the Dutch hour of a moment. */
export function amsterdamTime(moment: Date) {
  const parts: Record<string, string> = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      day: '2-digit',
      hour: '2-digit',
      hourCycle: 'h23',
      month: '2-digit',
      timeZone,
      year: 'numeric',
    })
      .formatToParts(moment)
      .map(({ type, value }) => [type, value]),
  )

  return { date: `${parts['year']}-${parts['month']}-${parts['day']}`, hour: Number(parts['hour']) }
}

/** The Dutch date after the one of `moment`. */
export function dayAfter(moment: Date) {
  const { date } = amsterdamTime(moment)

  return new Date(Date.parse(`${date}T12:00:00Z`) + day).toISOString().slice(0, 10)
}

const weekday = new Intl.DateTimeFormat('nl-NL', { timeZone, weekday: 'long' })

/** The line for the log of the run: counts, no names, addresses or numbers. */
export function describeReminders({ failed, limited, sent }: RemindersReport) {
  return sent + failed === 0 && !limited
    ? []
    : [`Reminders: ${sent} sent, ${failed} failed${limited ? ', limit of this run reached' : ''}`]
}

/** "Zaterdag om 16:45": the kick-off in plain words, in Dutch time. */
export function kickoffWords(kickoffAt: Date) {
  const name = weekday.format(kickoffAt)

  return `${name.charAt(0).toUpperCase()}${name.slice(1)} om ${formatTime(kickoffAt)}`
}

/** The clubs of the match in the order of the line: "sc Heerenveen – FC Twente". */
export function matchTitle(match: Pick<PredictionMatch, 'home' | 'opponent'>) {
  return match.home ? `sc Heerenveen – ${match.opponent}` : `${match.opponent} – sc Heerenveen`
}

/** The mail: the kick-off first, the button, and the way to turn the reminder off. */
export function reminderMail(
  match: PredictionMatch,
  to: string,
  environment: keyof typeof siteOrigins,
  unsubscribeCode: string,
): Mail {
  const origin = siteOrigins[environment]
  const address = `${origin}/fans/foarsizzing`

  return {
    ...frameMail({
      blocks: [
        {
          text: `${match.kickoffAt === null ? '' : kickoffWords(match.kickoffAt)} is de aftrap van ${matchTitle(match)}. Tot dan kun je nog voorspellen.`,
          type: 'paragraph',
        },
        { href: address, text: 'Voorspel de rust- en eindstand', type: 'button' },
        { href: address, type: 'address' },
        {
          link: { href: `${origin}/fans/herinnering/uitzetten?code=${unsubscribeCode}`, text: 'Zet hem uit' },
          quiet: true,
          text: 'Geen herinnering meer?',
          type: 'paragraph',
        },
      ],
      environment,
      environmentLine: false,
      subject: `Voorspel ${matchTitle(match)}`,
    }),
    to,
  }
}

/**
 * Sends the reminders that are due, and removes the records of old matches. It sends for a
 * match only when it is one of the open matches (`upcoming`), its form is open, its kick-off
 * is tomorrow in Dutch time and the Dutch hour is the reminder hour or later.
 * A supporter gets one mail per match, only with the reminder on, not blocked and without a
 * prediction for that match. The limit counts the mails of all matches together, in the order
 * of kick-off. The record of a mail is made just before it goes out and removed when it fails,
 * so a run that is repeated sends nothing twice and a mail that did not go out is tried again.
 * It gives only counts, and throws when the secret for the link is missing.
 */
export async function sendReminders(
  db: Database,
  now: Date,
  { env = process.env, send = (mail) => sendMail(mail, env) }: RemindersOptions = {},
): Promise<RemindersReport> {
  const report: RemindersReport = { failed: 0, limited: false, sent: 0 }

  // The privacy statement promises that a record goes a month after the match. A match without
  // a known kick-off counts by its date.
  await db.delete(supporterReminders).where(
    inArray(
      supporterReminders.matchId,
      db
        .select({ id: matches.id })
        .from(matches)
        .where(lt(matches.matchDate, new Date(now.getTime() - keepRecordDays * day).toISOString().slice(0, 10))),
    ),
  )

  const { hour, limit } = readReminderSettings(env)

  if (amsterdamTime(now).hour < hour) {
    return report
  }

  const tomorrow = dayAfter(now)
  const { upcoming } = await predictionMatches(db, now)
  // `upcoming` is in the order of kick-off, so the limit serves the earliest match first.
  const due = upcoming.filter(
    (match) => match.kickoffAt !== null && isOpen(match, now) && amsterdamTime(match.kickoffAt).date === tomorrow,
  )

  if (due.length === 0) {
    return report
  }

  const [already] = await db
    .select({ count: count() })
    .from(supporterReminders)
    .where(
      inArray(
        supporterReminders.matchId,
        due.map((match) => match.id),
      ),
    )

  const environment = parseEnv(siteEnvSchema, env).SITE_ENV
  let secret: string | undefined
  let streak = 0

  for (const match of due) {
    const left = limit - report.sent - report.failed
    const waiting = await waitingFor(db, match.id, left + 1)

    report.limited = waiting.length > left

    if (waiting.length === 0) {
      continue
    }

    // Only now: a server without the secret says so when there is something to send.
    secret ??= readReminderSecret(env)

    for (const { email, id } of waiting.slice(0, left)) {
      if (streak >= failuresInARow) {
        break
      }

      const [claimed] = await db.insert(supporterReminders).ignore().values({ matchId: match.id, supporterId: id })

      if (claimed.affectedRows === 0) {
        continue
      }

      try {
        await send(reminderMail(match, email, environment, makeReminderCode(id, secret, now)))
        report.sent += 1
        streak = 0
      } catch {
        await db
          .delete(supporterReminders)
          .where(and(eq(supporterReminders.supporterId, id), eq(supporterReminders.matchId, match.id)))
        report.failed += 1
        streak += 1
      }
    }

    if (report.limited || streak >= failuresInARow) {
      break
    }
  }

  // One mail to the editors, from the run that begins the reminders of tomorrow's matches, so
  // it doesn't come every quarter of an hour, or once for each match.
  if (report.limited && streak < failuresInARow && (already?.count ?? 0) === 0) {
    await send(limitMail(limit, environment)).catch(() => undefined)
  }

  return report
}

/** The mail to the editors when the limit of a run is reached. */
function limitMail(limit: number, environment: keyof typeof siteOrigins): Mail {
  return {
    ...frameMail({
      blocks: [
        {
          text: `Een run van de import stuurde ${limit} herinneringen en er wachten nog meer supporters.\nDe rest volgt bij de volgende runs. Is dat te langzaam, verhoog dan FANS_REMINDER_LIMIT,\nmaar kijk eerst naar de zendlimiet per uur van de hosting.`,
          type: 'paragraph',
        },
      ],
      environment,
      environmentLine: false,
      subject: 'Herinneringen voor de Foarsizzing: de limiet is bereikt',
    }),
    to: contactEmail,
  }
}

/** The supporters who wait for the reminder of a match, at most `most` of them. */
function waitingFor(db: Database, matchId: number, most: number) {
  return db
    .select({ email: supporters.email, id: supporters.id })
    .from(supporters)
    .leftJoin(predictions, and(eq(predictions.supporterId, supporters.id), eq(predictions.matchId, matchId)))
    .leftJoin(
      supporterReminders,
      and(eq(supporterReminders.supporterId, supporters.id), eq(supporterReminders.matchId, matchId)),
    )
    .where(
      and(
        eq(supporters.remindByEmail, true),
        isNull(supporters.disabledAt),
        isNull(predictions.id),
        isNull(supporterReminders.id),
      ),
    )
    .orderBy(supporters.id)
    .limit(most)
}
