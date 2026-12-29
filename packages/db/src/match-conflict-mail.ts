import { sendMail } from '@fansite/shared/mail'
import { readMailEnv } from '@fansite/shared/mail-env'
import { frameMail, type MailBlock } from '@fansite/shared/mail-frame'
import { environmentNames, siteOrigins } from '@fansite/shared/site-env'
import { and, asc, eq, inArray, isNotNull, isNull, notInArray, or } from 'drizzle-orm'

// The mails to the editors about a difference between Wikipedia and an entry of the editors
// (issue 577): one when the importer sees the difference, and one when it takes Wikipedia over
// after seven days. And one when a match with input of fans is gone from Wikipedia
// (issue 2431). The importer calls this after a run, outside the transaction that stores the
// matches, so a mail that does not go out never undoes a match.
import type { AlertOptions } from './alerts.ts'
import type { Database } from './client.ts'
import type { Match, MatchChange } from './schema.ts'

import { describeProblem, formatDateTime } from './alerts.ts'
import { conflictColumns, conflictRows } from './conflict-rows.ts'
import { partLabels, quietReasons, takenOverAt } from './match-conflicts.ts'
import { hasFanInput, readMatchContents } from './match-contents.ts'
import { adminUsers, editorRoles, matchChanges, matches, matchReports } from './schema.ts'

/** How a run mails about the differences. A test gives its own mailer: nothing real is sent. */
export type ConflictMailOptions = Pick<AlertOptions, 'clock' | 'env' | 'send' | 'write'>

type Kind = 'difference' | 'missing' | 'taken-over'

type Waiting = { change: MatchChange; hasReport: boolean; kind: Kind; match: Match }

/**
 * Mails the editors about the differences that have not been mailed yet, and records that it
 * did. Each owner and editor who is not turned off and has the mail on (`conflict_mail`, issue
 * 1156) gets a mail of their own, with the match, both values and the link to the page in the
 * admin; no name or address of an editor is in it. An author never gets it. It never throws: a
 * mail that cannot go out is a line in the log of the import, and is tried again at the next
 * run, because the difference stays unmailed. A difference is marked as mailed as soon as one
 * mail went out.
 */
export async function mailConflicts(db: Pick<Database, 'select' | 'update'>, options: ConflictMailOptions) {
  const write = options.write ?? console.log

  try {
    const waiting = await unmailed(db)

    if (waiting.length === 0) {
      return
    }

    const recipients = (
      await db
        .select({ email: adminUsers.email })
        .from(adminUsers)
        .where(
          and(inArray(adminUsers.role, editorRoles), eq(adminUsers.conflictMail, true), isNull(adminUsers.disabledAt)),
        )
        .orderBy(asc(adminUsers.id))
    ).map((row) => row.email)

    if (recipients.length === 0) {
      write(
        'Conflict mail: no owner or editor who wants the mail about a difference between Wikipedia and the editors, so none is sent.',
      )

      return
    }

    const env = options.env ?? process.env
    const { SITE_ENV } = readMailEnv(env)
    const now = (options.clock ?? (() => new Date()))()

    for (const { change, hasReport, kind, match } of waiting) {
      const mail = compose(kind, change, match, SITE_ENV, now, hasReport)
      let sent = 0

      for (const to of recipients) {
        try {
          await (options.send ?? ((mailed) => sendMail(mailed, env)))({ ...mail, to })
          sent++
        } catch (error) {
          write(`Conflict mail: the mail about match ${match.id} could not be sent: ${describeProblem(error)}`)
        }
      }

      if (sent > 0) {
        await db
          .update(matchChanges)
          .set(kind === 'taken-over' ? { takenOverMailedAt: now } : { mailedAt: now })
          .where(eq(matchChanges.id, change.id))
      }
    }
  } catch (error) {
    write(`Conflict mail: could not mail the differences: ${describeProblem(error)}`)
  }
}

function compose(
  kind: Kind,
  change: MatchChange,
  match: Match,
  siteEnv: keyof typeof siteOrigins,
  now: Date,
  hasReport: boolean,
) {
  const clubs = match.home ? `sc Heerenveen - ${match.opponent}` : `${match.opponent} - sc Heerenveen`
  const title = `${match.round} (${match.competition}): ${clubs}`
  const environment = environmentNames[siteEnv]
  const link = `${siteOrigins[siteEnv]}/beheer/wedstrijden/${match.id}`

  if (kind === 'missing') {
    return frameMail({
      blocks: [
        {
          text: `${title} staat niet meer op de pagina van Wikipedia. Er hangt inbreng van fans aan, dus de import haalt de wedstrijd niet weg.`,
          type: 'paragraph',
        },
        { text: 'De wedstrijd blijft staan tot iemand beslist.', type: 'paragraph' },
        { href: link, text: 'Beslis op de pagina van de wedstrijd', type: 'link' },
      ],
      environment: siteEnv,
      subject: `[${environment}] Wikipedia noemt een wedstrijd niet meer: ${title}`,
    })
  }

  const part = change.part === null ? '' : partLabels[change.part]
  const { lines, rows } = conflictRows(change)
  const table: MailBlock = { columns: [...conflictColumns], name: 'Wat er verschilt', rows, type: 'table' }
  const full: MailBlock[] =
    lines === undefined
      ? []
      : [
          { text: `Alle ${part}`, type: 'heading' },
          { text: `Onze invoer: ${lines.entry}\nWikipedia: ${lines.wikipedia}`, type: 'paragraph' },
        ]

  if (kind === 'taken-over') {
    return frameMail({
      blocks: [
        {
          text: `Niemand besliste in zeven dagen over de ${part} van ${title}, dus de import heeft de waarde van Wikipedia overgenomen.`,
          type: 'paragraph',
        },
        table,
        { href: link, text: 'De wedstrijd in het beheer', type: 'link' },
        ...full,
      ],
      environment: siteEnv,
      subject: `[${environment}] De import nam Wikipedia over: ${title}`,
    })
  }

  const takenOver = takenOverAt(change, now)
  // The goals of a match with a report are the report's (issue 1077).
  const later =
    hasReport && change.part === 'goals'
      ? 'De doelpunten zijn van de wedstrijdgegevens, dus de import neemt de waarde van Wikipedia nooit over. Heeft Wikipedia gelijk? Pas dan de gegevens aan.'
      : takenOver === undefined
        ? 'Het seizoen is voorbij of bijna voorbij, dus de import neemt de waarde van Wikipedia niet vanzelf over.'
        : `Beslist niemand, dan neemt de import de waarde van Wikipedia over vanaf ${formatDateTime(takenOver)}, als Wikipedia die dan nog zegt.`

  return frameMail({
    blocks: [
      { text: `Wikipedia zegt iets anders dan onze redactie over de ${part} van ${title}.`, type: 'paragraph' },
      table,
      { text: `Onze invoer blijft staan tot iemand beslist. ${later}`, type: 'paragraph' },
      { href: link, text: 'Beslis op de pagina van de wedstrijd', type: 'link' },
      ...full,
    ],
    environment: siteEnv,
    subject: `[${environment}] Wikipedia wijkt af van onze invoer: ${title}`,
  })
}

/** The differences nobody was mailed about yet, oldest first. */
async function unmailed(db: Pick<Database, 'select'>): Promise<Waiting[]> {
  const rows = await db
    .select({ change: matchChanges, match: matches, reportOf: matchReports.matchId })
    .from(matchChanges)
    .innerJoin(matches, eq(matchChanges.matchId, matches.id))
    .leftJoin(matchReports, eq(matchReports.matchId, matches.id))
    .where(
      and(
        isNotNull(matchChanges.part),
        // The kept goals of the old fansite and a difference between two sources are no
        // difference between Wikipedia and an entry of the editors.
        notInArray(matchChanges.reason, [...quietReasons]),
        or(
          and(eq(matchChanges.status, 'pending'), isNull(matchChanges.mailedAt)),
          and(
            eq(matchChanges.status, 'accepted'),
            eq(matchChanges.resolution, 'stood'),
            isNull(matchChanges.takenOverMailedAt),
          ),
        ),
      ),
    )
    .orderBy(asc(matchChanges.id))

  const differences = rows.map(({ change, match, reportOf }): Waiting => ({
    change,
    hasReport: reportOf !== null,
    kind: change.status === 'pending' ? 'difference' : 'taken-over',
    match,
  }))

  return [...differences, ...(await unmailedRemovals(db))]
}

/** The matches with fans' input that left Wikipedia and were not mailed yet, oldest first. */
async function unmailedRemovals(db: Pick<Database, 'select'>): Promise<Waiting[]> {
  const rows = await db
    .select({ change: matchChanges, match: matches })
    .from(matchChanges)
    .innerJoin(matches, eq(matchChanges.matchId, matches.id))
    .where(
      and(
        isNull(matchChanges.part),
        isNull(matchChanges.newValue),
        eq(matchChanges.status, 'pending'),
        isNull(matchChanges.mailedAt),
      ),
    )
    .orderBy(asc(matchChanges.id))
  const contents = await readMatchContents(
    db,
    rows.map((row) => row.match.id),
  )

  return rows.flatMap(({ change, match }): Waiting[] => {
    const found = contents.get(match.id)

    return found !== undefined && hasFanInput(found) ? [{ change, hasReport: false, kind: 'missing', match }] : []
  })
}
