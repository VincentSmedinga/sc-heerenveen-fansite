import type { Mail } from '@fansite/shared/mail'

import { sendMail } from '@fansite/shared/mail'
import { readMailEnv } from '@fansite/shared/mail-env'
import { frameMail } from '@fansite/shared/mail-frame'
import { environmentNames, siteOrigins } from '@fansite/shared/site-env'
import { and, asc, eq, gte, inArray, isNotNull, isNull, notExists, sql } from 'drizzle-orm'

// The mail about doubtful items (issue 2091), a step of the run that cron starts every quarter
// of an hour, after the feeds are read. Three times a day, at 07:00, 15:00 and 23:00 Dutch
// time, the first run after the moment mails the owners and editors who turned the mail on the
// doubtful items that no earlier mail had. A link in the mail opens a page in the admin, where
// a button after logging in decides; the link itself gives no right.
import type { Database } from './client.ts'

import { adminUsers, doubtfulMailItems, doubtfulMails, editorRoles, items, sources } from './schema.ts'
import { amsterdamTime } from './send-reminders.ts'

/** The hours of the day, Dutch time, after which the first run sends the mail. */
export const mailHours = [7, 15, 23] as const

/** How many lines a mail has at most, the oldest first; the rest waits for the next moment. */
export const maxLines = 25

/** An item first seen longer ago than this is in no mail; it stays in the list of the admin. */
export const windowDays = 7

const day = 24 * 60 * 60 * 1000

/** One copy of a headline: an item of a source. */
export type Copy = { id: number; paywalled: boolean; source: string; url: string }

/** The environment variables (SITE_ENV and the mailbox) and the mailer. A test gives both. */
export type DoubtfulMailOptions = {
  env?: Record<string, string | undefined>
  /** Sends a mail. A test gives a fake one, so nothing real is sent. */
  send?: (mail: Mail) => Promise<void>
}

/** What a run of the step did: counts and error codes, nothing about who or what. */
export type DoubtfulMailReport = {
  /** The error codes of the mails that could not be sent. */
  codes: string[]
  failed: number
  /** The lines of the mail of this run, 0 when there was nothing to do. */
  lines: number
  sent: number
}

/** A line of a mail: every copy of one headline. */
export type Line<Item> = { copies: Item[]; title: string }

/** The line for the log of the run: counts and error codes, no name, address or headline. */
export function describeDoubtfulMail({ codes, failed, lines, sent }: DoubtfulMailReport) {
  if (lines === 0) {
    return []
  }

  const counts = `${lines} ${lines === 1 ? 'line' : 'lines'}, ${sent} sent, ${failed} failed`

  return failed === 0 ? [`Doubtful mail: ${counts}`] : [`Doubtful mail: warning, ${counts} (${codes.join(', ')})`]
}

/** The address of the page of a mail in the admin, without the origin. */
export function doubtfulMailPath(mailId: number) {
  return `/beheer/berichten/mail/${mailId}`
}

/**
 * The copies as lines, in the order in which their headline comes first. Two headlines are the
 * same line only when they are exactly the same.
 */
export function groupCopies<Item extends { title: string }>(rows: readonly Item[]): Line<Item>[] {
  const lines = new Map<string, Item[]>()

  for (const row of rows) {
    const copies = lines.get(row.title)

    if (copies === undefined) {
      lines.set(row.title, [row])
    } else {
      copies.push(row)
    }
  }

  return [...lines].map(([title, copies]) => ({ copies, title }))
}

/** The anchor of a line on that page: the number of its first copy. */
export function lineAnchor(itemId: number) {
  return `regel-${itemId}`
}

/** The copy a line links to: the first one that is not behind a paywall, else the first. */
export function linkedCopy<Item extends { paywalled: boolean }>(copies: readonly Item[]) {
  return copies.find((copy) => !copy.paywalled) ?? copies[0]!
}

/**
 * The moment a run at `now` is for, in Dutch time, as `2026-12-13 07:00`: the latest of
 * `mailHours` that has passed, which before the first of a day is the last of the day before.
 * It reads the Dutch clock and never counts with an offset, so summer and winter time take care
 * of themselves; no moment falls in the hour that the change skips or repeats.
 */
export function momentOf(now: Date) {
  const { date, hour } = amsterdamTime(now)
  const passed = mailHours.findLast((moment) => moment <= hour)
  const onDay = passed === undefined ? new Date(Date.parse(`${date}T12:00:00Z`) - day).toISOString().slice(0, 10) : date

  return `${onDay} ${String(passed ?? mailHours.at(-1)!).padStart(2, '0')}:00`
}

/**
 * The lines of a new mail, at most `maxLines`, the headline that was seen first first. An item
 * is in it when it is `doubtful`, not hidden and not approved, its source is switched on, the
 * importer first saw it in the last `windowDays` days, and no mail that went out had the item
 * or its exact headline.
 */
export async function newLines(db: Database, now: Date): Promise<Line<Copy & { title: string }>[]> {
  const found = await db
    .select({ id: items.id, paywalled: items.paywalled, source: sources.name, title: items.title, url: items.url })
    .from(items)
    .innerJoin(sources, eq(items.sourceId, sources.id))
    .where(
      and(
        eq(items.relevance, 'doubtful'),
        isNull(items.hiddenAt),
        isNull(items.approvedAt),
        eq(sources.enabled, true),
        gte(items.firstSeenAt, new Date(now.getTime() - windowDays * day)),
        notExists(
          db
            .select({ one: sql`1` })
            .from(doubtfulMailItems)
            .innerJoin(doubtfulMails, eq(doubtfulMailItems.mailId, doubtfulMails.id))
            .where(and(eq(doubtfulMailItems.itemId, items.id), isNotNull(doubtfulMails.sentAt))),
        ),
      ),
    )
    .orderBy(asc(items.firstSeenAt), asc(items.id))

  if (found.length === 0) {
    return []
  }

  // The database compares headlines without regard to case, so this finds too much; the set
  // below compares them exactly.
  const mailed = new Set(
    (
      await db
        .selectDistinct({ title: doubtfulMailItems.title })
        .from(doubtfulMailItems)
        .innerJoin(doubtfulMails, eq(doubtfulMailItems.mailId, doubtfulMails.id))
        .where(
          and(
            isNotNull(doubtfulMails.sentAt),
            inArray(doubtfulMailItems.title, [...new Set(found.map((row) => row.title))]),
          ),
        )
    ).map((row) => row.title),
  )

  return groupCopies(found.filter((row) => !mailed.has(row.title))).slice(0, maxLines)
}

/** The code of an error, or its name: never its message, which can quote an address. */
export function problemCode(error: unknown): string {
  for (let cause = error; typeof cause === 'object' && cause !== null; cause = (cause as { cause?: unknown }).cause) {
    const { code } = cause as { code?: unknown }

    if (typeof code === 'string' && /^[A-Z][A-Z0-9_]*$/u.test(code)) {
      return code
    }
  }

  return error instanceof Error ? error.name : 'unknown error'
}

/**
 * The sources of a line, each once, in the order of the copies. A source is for subscribers
 * only when every copy it has of the line is.
 */
export function sourcesOfCopies(copies: readonly Pick<Copy, 'paywalled' | 'source'>[]) {
  const found = new Map<string, boolean>()

  for (const { paywalled, source } of copies) {
    found.set(source, (found.get(source) ?? true) && paywalled)
  }

  return [...found].map(([name, paywalled]) => ({ name, paywalled }))
}

/** Who gets the mail: every owner and editor who is not turned off and has the mail on. */
async function listRecipients(db: Database) {
  const rows = await db
    .select({ email: adminUsers.email })
    .from(adminUsers)
    .where(and(inArray(adminUsers.role, editorRoles), eq(adminUsers.doubtfulMail, true), isNull(adminUsers.disabledAt)))
    .orderBy(asc(adminUsers.id))

  return rows.map((row) => row.email)
}

/**
 * Writes the lines of the mail of a moment, before it goes out, so the link in it has a number
 * and a page from the start. A moment that was tried before keeps its number and gets the lines
 * of this try.
 */
async function storeMail(db: Database, moment: string, lines: readonly Line<Copy>[]) {
  return db.transaction(async (transaction) => {
    await transaction.insert(doubtfulMails).values({ moment }).onDuplicateKeyUpdate({ set: { moment } })

    const [mail] = await transaction
      .select({ id: doubtfulMails.id })
      .from(doubtfulMails)
      .where(eq(doubtfulMails.moment, moment))
    const { id } = mail!

    await transaction.delete(doubtfulMailItems).where(eq(doubtfulMailItems.mailId, id))
    await transaction
      .insert(doubtfulMailItems)
      .values(lines.flatMap(({ copies, title }) => copies.map((copy) => ({ itemId: copy.id, mailId: id, title }))))

    return id
  })
}

/** A headline or a name on one line, so a feed can't add lines of its own to the mail. */
const oneLine = (text: string) => text.replaceAll(/[\p{Cc}\s]+/gu, ' ').trim()

/**
 * The mail, the same for every recipient: per line the headline, the sources, the link to the
 * source and the link to our page. Nothing else of a source.
 */
export function composeMail(
  lines: readonly Line<Copy>[],
  mailId: number,
  siteEnv: keyof typeof siteOrigins,
): Omit<Mail, 'to'> {
  const origin = siteOrigins[siteEnv]
  const page = `${origin}${doubtfulMailPath(mailId)}`
  const one = lines.length === 1

  return frameMail({
    blocks: [
      {
        text: `Het relevantiefilter houdt ${one ? 'dit bericht' : 'deze berichten'} van de site tot iemand van de redactie ${one ? 'het' : 'ze'} bekijkt.\nNa het inloggen beslis je erover.`,
        type: 'paragraph',
      },
      {
        items: lines.map(({ copies, title }) => {
          const source = linkedCopy(copies).url

          return {
            links: [
              // An address that is no web address would stop the mail about every item.
              ...(/^https?:\/\//iu.test(source) ? [{ href: source, text: 'Bij de bron' }] : []),
              { href: `${page}#${lineAnchor(copies[0]!.id)}`, text: 'Beslissen' },
            ],
            meta: sourcesOfCopies(copies)
              .map(({ name, paywalled }) => `${oneLine(name)}${paywalled ? ' (voor abonnees)' : ''}`)
              .join(', '),
            title: oneLine(title),
          }
        }),
        type: 'list',
      },
      { href: page, text: 'Alle regels samen', type: 'link' },
      {
        link: { href: `${origin}/beheer/mijn-account`, text: 'Zet hem uit' },
        quiet: true,
        text: 'Je krijgt deze mail omdat de mail over twijfelgevallen bij je account aan staat.',
        type: 'paragraph',
      },
    ],
    environment: siteEnv,
    environmentLine: false,
    subject: `[${environmentNames[siteEnv]}] ${lines.length} ${one ? 'nieuw twijfelgeval' : 'nieuwe twijfelgevallen'}`,
  })
}

/**
 * Sends the mail of the moment that `now` is in, when no run did that yet. Each recipient gets
 * a mail of their own. The mail counts as sent, and its items as mailed, when it went out to at
 * least one of them; otherwise the next run tries again. The record that it went out is made
 * after the sending: a run that stops in between sends the mail once more, which we choose over
 * losing it. It throws when the settings or the database fail; the caller makes a warning of
 * that.
 */
export async function sendDoubtfulMail(
  db: Database,
  now: Date,
  { env = process.env, send = (mail) => sendMail(mail, env) }: DoubtfulMailOptions = {},
): Promise<DoubtfulMailReport> {
  const report: DoubtfulMailReport = { codes: [], failed: 0, lines: 0, sent: 0 }
  const moment = momentOf(now)
  const [known] = await db
    .select({ doneAt: doubtfulMails.doneAt })
    .from(doubtfulMails)
    .where(eq(doubtfulMails.moment, moment))

  if (known !== undefined && known.doneAt !== null) {
    return report
  }

  const recipients = await listRecipients(db)
  const lines = recipients.length === 0 ? [] : await newLines(db, now)

  if (lines.length === 0) {
    // Also without a recipient: the mail of who turns it on starts at the next moment.
    await finishMoment(db, moment, now)

    return report
  }

  const { SITE_ENV } = readMailEnv(env)
  const mailId = await storeMail(db, moment, lines)
  const mail = composeMail(lines, mailId, SITE_ENV)
  const codes = new Set<string>()

  report.lines = lines.length

  for (const to of recipients) {
    try {
      await send({ ...mail, to })
      report.sent += 1
    } catch (error) {
      codes.add(problemCode(error))
      report.failed += 1
    }
  }

  if (report.sent > 0) {
    await db.update(doubtfulMails).set({ doneAt: now, sentAt: now }).where(eq(doubtfulMails.id, mailId))
  }

  report.codes = [...codes]

  return report
}

/** Notes that there is nothing left to do for a moment, without a mail. */
async function finishMoment(db: Database, moment: string, now: Date) {
  await db
    .insert(doubtfulMails)
    .values({ doneAt: now, moment })
    .onDuplicateKeyUpdate({ set: { doneAt: now } })
}
