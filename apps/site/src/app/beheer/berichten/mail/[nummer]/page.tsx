import type { Metadata } from 'next'

import { lineAnchor } from '@fansite/db/doubtful-mail'
import { editorRoles } from '@fansite/db/schema'
import { amsterdamToUtc } from '@fansite/db/season'
import { Button, Card, Form, Heading, Link, List, NewsItem, Page, Text, Time } from '@fansite/design-system'
import { formatNumber } from '@fansite/design-system/number'
import { formatTime } from '@fansite/shared/time'
import { notFound } from 'next/navigation'

import { itemsPath } from '#src/app/beheer/berichten/paths'
import { adminAreas } from '#src/beheer/areas'
import { compact } from '#src/beheer/density'
import {
  approvalOf,
  canUndo,
  findMail,
  hideOf,
  type LineState,
  listMailLines,
  type MailLine,
  notPlacedReason,
} from '#src/beheer/doubtful-mail'
import { parseItemId } from '#src/beheer/items'
import { requireRole, sendToLoginForMail } from '#src/beheer/require-role'
import { getDatabase } from '#src/database'
import { dateTimeOf, formatNewsTime } from '#src/news'

import {
  submitDoubtfulApprove,
  submitDoubtfulApproveAll,
  submitDoubtfulReject,
  submitDoubtfulRejectAll,
  submitDoubtfulUndo,
} from './actions'

// Render on each request: who is logged in and what was decided are not known when the site is
// built.
export const dynamic = 'force-dynamic'

export const metadata: Metadata = { robots: { follow: false, index: false }, title: 'Twijfelgevallen' }

type SearchParams = Record<string, string | string[] | undefined>

const stateWords = {
  hidden: 'niet geplaatst',
  'on-site': 'op de site',
  open: 'open',
} as const satisfies Record<LineState, string>

const dayFormat = new Intl.DateTimeFormat('nl-NL', {
  day: 'numeric',
  month: 'long',
  timeZone: 'UTC',
  weekday: 'long',
})

/** "zondag 13 december om 07:00" from the moment of a mail, which is in Dutch time. */
function mailMoment(moment: string) {
  const [date = '', time = ''] = moment.split(' ')

  return `${dayFormat.format(new Date(`${date}T12:00:00Z`))} om ${formatTime(amsterdamToUtc(date, time))}`
}

const linesWord = (count: number) => (count === 1 ? 'regel' : 'regels')

// The page of one mail about doubtful items (issue 2091), which the links in the mail open. A
// link changes nothing: only a button, after logging in, does. Each button is a form that
// posts, so the page works without JavaScript, and the notice after it says what the database
// says now.
export default async function DoubtfulMailPage({
  params,
  searchParams,
}: {
  params: Promise<{ nummer?: string }>
  searchParams: Promise<SearchParams>
}) {
  const mailId = parseItemId((await params).nummer)

  await sendToLoginForMail(mailId)
  await requireRole(...editorRoles)

  const { db } = getDatabase()
  const mail = mailId === undefined ? undefined : await findMail(db, mailId)

  if (mail === undefined) {
    notFound()
  }

  const lines = await listMailLines(db, mail.id)
  const query = await searchParams
  const notice = noticeFor(lines, query)
  const open = lines.filter((line) => line.state === 'open').length
  const now = new Date()

  return (
    <Page.Main areas={adminAreas} className={compact}>
      <Page.Cell area="head">
        <Heading level={1}>Twijfelgevallen</Heading>
        <Text appearance="intro">
          De mail van {mailMoment(mail.moment)}. Het filter houdt deze berichten van de site tot iemand van de redactie
          beslist.
        </Text>
      </Page.Cell>
      <Page.Cell area="main">
        {notice === undefined ? null : (
          <Card aria-labelledby="gedaan-kop" surface="soft">
            <Heading id="gedaan-kop" level={2}>
              {notice.heading}
            </Heading>
            <Text>{notice.text}</Text>
          </Card>
        )}
        {query['fout'] === 'weg' ? (
          <Card aria-labelledby="weg-kop" surface="soft">
            <Heading id="weg-kop" level={2}>
              Dit bericht staat niet in deze mail
            </Heading>
            <Text>Er is niets veranderd.</Text>
          </Card>
        ) : null}
        {open === 0 ? null : (
          <Card aria-labelledby="alles-kop">
            <Heading id="alles-kop" level={2}>
              Alles in één keer
            </Heading>
            <Form action={submitDoubtfulApproveAll.bind(null, mail.id)}>
              <Form.Buttons>
                <Button type="submit">
                  Alles op de site zetten ({formatNumber(open)} {linesWord(open)})
                </Button>
                <Button appearance="soft" formAction={submitDoubtfulRejectAll.bind(null, mail.id)} type="submit">
                  Alles niet plaatsen ({formatNumber(open)} {linesWord(open)})
                </Button>
              </Form.Buttons>
            </Form>
          </Card>
        )}
        <Card aria-labelledby="regels-kop">
          <Heading id="regels-kop" level={2}>
            Berichten in deze mail
          </Heading>
          {lines.length === 0 ? (
            <Text>De berichten van deze mail bestaan niet meer.</Text>
          ) : (
            <List loose role="list">
              {lines.map((line) => (
                <List.Item id={lineAnchor(line.id)} key={line.id}>
                  <NewsItem
                    dateTime={dateTimeOf(line.linked.publishedAt)}
                    details={[stateWords[line.state]]}
                    headline={line.linked.title}
                    href={line.linked.url}
                    paywalled={line.linked.paywalled}
                    source={line.sources.join(', ')}
                    time={formatNewsTime(line.linked.publishedAt, now)}
                  />
                  <DecidedText line={line} now={now} />
                  {line.state === 'open' ? (
                    <Form action={submitDoubtfulApprove.bind(null, mail.id, line.id)}>
                      <Form.Buttons>
                        <Button aria-label={`Op de site zetten: ${line.linked.title}`} type="submit">
                          Op de site zetten
                        </Button>
                        <Button
                          appearance="soft"
                          aria-label={`Niet plaatsen: ${line.linked.title}`}
                          formAction={submitDoubtfulReject.bind(null, mail.id, line.id)}
                          type="submit"
                        >
                          Niet plaatsen
                        </Button>
                      </Form.Buttons>
                    </Form>
                  ) : null}
                  {canUndo(line) ? (
                    <Form action={submitDoubtfulUndo.bind(null, mail.id, line.id)}>
                      <Button appearance="soft" aria-label={`Herstellen: ${line.linked.title}`} type="submit">
                        Herstellen
                      </Button>
                    </Form>
                  ) : null}
                </List.Item>
              ))}
            </List>
          )}
        </Card>
        <Text>
          <Link href="/beheer/berichten">Alle berichten</Link>
        </Text>
      </Page.Cell>
    </Page.Main>
  )
}

/** A count from the address: a whole number from 0, as digits only. */
function count(value: string | string[] | undefined) {
  return typeof value === 'string' && /^(?:0|[1-9]\d{0,3})$/u.test(value) ? Number(value) : undefined
}

/** Who decided a line and when, or why it is where it is. Nothing to say of an open line. */
function DecidedText({ line, now }: { line: MailLine; now: Date }) {
  if (line.storyHides.length > 0) {
    const notOnSite = itemsPath({ editorsOnly: false, group: 'not-on-site', page: 1, search: '' })

    return line.storyHides.map(({ hiddenAt, hiddenByName, hiddenReason, story }) => (
      <Text key={story}>
        Het verhaal is verborgen op <Time dateTime={dateTimeOf(hiddenAt)}>{formatNewsTime(hiddenAt, now)}</Time> door{' '}
        {hiddenByName ?? 'een verwijderd account'}. Reden: {hiddenReason}. Terugzetten doe je bij{' '}
        <Link href={notOnSite}>Berichten</Link> met “Toon weer”.
      </Text>
    ))
  }

  if (line.state === 'open') {
    return null
  }

  if (line.state === 'on-site') {
    const approval = approvalOf(line)

    return (
      <Text>
        {approval === undefined ? (
          'Op de site: het filter vindt dit bericht relevant.'
        ) : (
          <>
            Op de site gezet op{' '}
            <Time dateTime={dateTimeOf(approval.approvedAt!)}>{formatNewsTime(approval.approvedAt!, now)}</Time> door{' '}
            {approval.approvedByName ?? 'een verwijderd account'}.
          </>
        )}
      </Text>
    )
  }

  const hide = hideOf(line)
  const who = (
    <>
      op <Time dateTime={dateTimeOf(hide.hiddenAt!)}>{formatNewsTime(hide.hiddenAt!, now)}</Time> door{' '}
      {hide.hiddenByName ?? 'een verwijderd account'}
    </>
  )

  return (
    <Text>
      {hide.hiddenReason === notPlacedReason ? (
        <>Niet geplaatst {who}.</>
      ) : (
        <>
          Verborgen {who}.{hide.hiddenReason === null ? '' : ` Reden: ${hide.hiddenReason}.`} Herstellen doe je bij
          Berichten.
        </>
      )}
    </Text>
  )
}

/**
 * The notice after an action, when the database says it is true: a made-up address can't claim
 * an action that never happened.
 */
function noticeFor(lines: readonly MailLine[], { aantal, gedaan, over, regel }: SearchParams) {
  if (gedaan === 'alles-geplaatst' || gedaan === 'alles-niet-geplaatst') {
    const done = count(aantal)
    const skipped = count(over)
    const state = gedaan === 'alles-geplaatst' ? 'on-site' : 'hidden'

    if (
      done === undefined ||
      skipped === undefined ||
      done + skipped !== lines.length ||
      done > lines.filter((line) => line.state === state).length
    ) {
      return undefined
    }

    const words = state === 'on-site' ? 'op de site gezet' : 'niet geplaatst'

    return {
      heading: done === 0 ? 'Niets veranderd' : state === 'on-site' ? 'Op de site gezet' : 'Niet geplaatst',
      text: `${formatNumber(done)} ${linesWord(done)} ${words}, ${formatNumber(skipped)} overgeslagen.${skipped > 0 ? ' Daarover was al besloten.' : ''}`,
    }
  }

  const id = parseItemId(regel)
  const line = lines.find((found) => found.id === id)

  if (line === undefined) {
    return undefined
  }

  const title = line.linked.title

  switch (gedaan) {
    case 'al-besloten':
      // An open line has nothing to say, unless it has a copy of a hidden story. An old page's
      // "Herstellen" leaves that copy, and the line can be open then.
      return line.state === 'open' && line.copies.every((copy) => copy.storyHide === null)
        ? undefined
        : { heading: 'Niets veranderd', text: `${title}. Over dit bericht was al besloten.` }
    case 'geplaatst':
      return line.state === 'on-site'
        ? { heading: 'Op de site gezet', text: `${title}. Staat binnen vijf minuten op de site.` }
        : undefined
    case 'niet-geplaatst':
      return line.state === 'hidden'
        ? { heading: 'Niet geplaatst', text: `${title}. Dit bericht komt niet op de site.` }
        : undefined
    case 'teruggedraaid':
      if (line.state === 'hidden' || approvalOf(line) !== undefined) {
        return undefined
      }

      return {
        heading: 'Teruggedraaid',
        text:
          line.state === 'open'
            ? `${title}. Je kunt er weer over beslissen. Stond het op de site, dan is het daar binnen vijf minuten weg.`
            : `${title}. Blijft op de site, want het filter vindt het nu relevant.`,
      }
    default:
      return undefined
  }
}
