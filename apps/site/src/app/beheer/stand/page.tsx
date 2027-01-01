import type { Metadata } from 'next'
import type { ReactNode } from 'react'

import { backupText, sizeText, usageText, type UsageValue } from '@fansite/db/site-status'
import { Card, CardLink, Heading, List, Page, SplitBar, Strong, Tag, Text } from '@fansite/design-system'
import { formatNumber } from '@fansite/design-system/number'

import { standAreas } from '#src/beheer/areas'
import { compact } from '#src/beheer/density'
import { requireRole } from '#src/beheer/require-role'
import {
  earlierDumpName,
  earlierDumpTime,
  type Figure,
  momentText,
  readSiteStatusPage,
  type SiteStatus,
  staleAfterMs,
} from '#src/beheer/site-status-page'
import { getDatabase } from '#src/database'

// Render on each request: who is logged in and what the database holds are not known when the
// site is built.
export const dynamic = 'force-dynamic'

export const metadata: Metadata = { robots: { follow: false, index: false }, title: 'Stand van de site' }

// A row of a card: the name, and what belongs to it at the end, or under it when there is no
// room.
const rowStyle = {
  columnGap: 'var(--hf-space-m)',
  display: 'flex',
  flexWrap: 'wrap',
  justifyContent: 'space-between',
} as const

// Site › Stand (issue 3063): whether the imports work and how full the server is, as the
// importer last measured it. For the owner only.
export default async function SiteStatusPage() {
  await requireRole('owner')

  const now = new Date()
  const status = await readSiteStatusPage(getDatabase().db, now)

  return (
    <Page.Main areas={standAreas} className={compact} columns="equal">
      <Page.Cell area="head">
        <Heading level={1}>Stand van de site</Heading>
        <Text appearance="intro">{freshness(status.figuresAt, now)}</Text>
      </Page.Cell>
      <Page.Cell area="import">
        <ImportCard imports={status.imports} now={now} />
      </Page.Cell>
      <Page.Cell area="server">
        <ServerCard now={now} status={status} />
      </Page.Cell>
    </Page.Main>
  )
}

function freshness(figuresAt: Date | undefined, now: Date) {
  if (figuresAt === undefined) return 'De importer heeft nog niet gemeten.'

  const text = momentText(figuresAt, now)
  // "om 12:45" today, and "gisteren 23:00" or "28 december 10:00" for an older day.
  const moment = text.startsWith('vandaag ') ? text.slice('vandaag '.length) : text

  if (now.getTime() - figuresAt.getTime() > staleAfterMs) {
    return `De cijfers zijn van ${moment}. De importer draait mogelijk niet.`
  }

  // In the first hour after midnight the last measurement is of yesterday.
  const updated = moment.replace(/(\d\d:\d\d)$/u, 'om $1')

  return `Bijgewerkt ${updated}. De cijfers worden elk kwartier opgehaald.`
}

function ImportCard({ imports, now }: { imports: SiteStatus['imports']; now: Date }) {
  const { failing, feeds, matches, runsYesterday, squad, standings } = imports
  const successes = [
    { at: feeds.at, name: `Feeds (${formatNumber(feeds.succeeding)} van de ${formatNumber(feeds.total)})` },
    { at: matches, name: 'Wedstrijden' },
    { at: squad, name: 'Selectie' },
    { at: standings, name: 'Stand' },
  ]

  return (
    <Card aria-labelledby="import-kop" surface={failing.length === 0 ? 'default' : 'warm'}>
      <Heading id="import-kop" level={2}>
        Import
      </Heading>
      <Heading id="mislukt-kop" level={3}>
        Mislukt nu
      </Heading>
      {failing.length === 0 ? (
        <Text>{nothingFailing(feeds.total)}</Text>
      ) : (
        <List aria-labelledby="mislukt-kop" lines role="list">
          {failing.map(({ error, label, name, since, times }) => (
            <List.Item key={label}>
              <Text style={rowStyle}>
                <Strong>{name}</Strong> <Tag tone="attention">{`${formatNumber(times)} keer`}</Tag>
              </Text>
              <Text appearance="meta">
                Sinds {momentText(since, now)}.{error ? ` Laatste fout: ${sentence(error)}` : ''}
              </Text>
            </List.Item>
          ))}
        </List>
      )}
      <Heading id="gelukt-kop" level={3}>
        Laatst gelukt
      </Heading>
      <List aria-labelledby="gelukt-kop" lines role="list">
        {successes.map(({ at, name }) => (
          <Row key={name} name={name}>
            {at === null ? 'nog niet' : momentText(at, now)}
          </Row>
        ))}
        <Row name={`Gisteren: ${formatNumber(runsYesterday)} ${runsYesterday === 1 ? 'run' : 'runs'}`}>
          {failing.length === 0
            ? 'alles gelukt'
            : `${formatNumber(failing.length)} ${failing.length === 1 ? 'onderdeel' : 'onderdelen'} mislukt`}
        </Row>
      </List>
      <Card.Strip tone="blue">
        <CardLink href="/bronnen">Naar Bronnen</CardLink>
      </Card.Strip>
    </Card>
  )
}

const nothingFailing = (total: number) => (total > 1 ? `Niets. Alle ${formatNumber(total)} feeds lukken.` : 'Niets.')

/** The error of the log as a sentence: with a stop at the end. */
const sentence = (text: string) => (/[.!?…]$/u.test(text) ? text : `${text}.`)

/** The words of a figure: what was measured, or why there is nothing new. */
function figureText<Value>(figure: Figure<Value>, now: Date, failure: string, text: (value: Value) => string) {
  if (!figure.tried) return 'nog niet gemeten'

  const { known } = figure

  if (figure.failed || known === undefined) {
    return known === undefined
      ? failure
      : `${failure}. Laatst bekend, ${momentText(known.at, now)}: ${text(known.value)}`
  }

  return text(known.value)
}

function Item({ children, name }: { children: ReactNode; name: string }) {
  return (
    <List.Item>
      <Text>{name}</Text>
      <Text appearance="meta">{children}</Text>
    </List.Item>
  )
}

function Row({ children, name }: { children: ReactNode; name: string }) {
  return (
    <List.Item style={rowStyle}>
      <Text as="span">{name}</Text>{' '}
      <Text appearance="meta" as="span">
        {children}
      </Text>
    </List.Item>
  )
}

function ServerCard({ now, status }: { now: Date; status: SiteStatus }) {
  const { backup, dailyReportSentAt, memory, storage } = status
  const [newest, earlier] = backup.known?.value ?? []

  return (
    <Card aria-labelledby="server-kop">
      <Heading id="server-kop" level={2}>
        Server
      </Heading>
      <List lines role="list">
        <UsageItem figure={memory} name="Geheugen" now={now} />
        <UsageItem figure={storage} name="Opslag" now={now} />
        <Item name="Back-up">{figureText(backup, now, 'niet te bepalen', () => backupText(newest ?? null, now))}</Item>
        {earlier && !backup.failed && (
          <Item name={earlierDumpName(earlier, now)}>
            {earlierDumpTime(earlier, now)}, {sizeText(earlier.bytes)}
          </Item>
        )}
        <Item name="Dagrapport">
          {dailyReportSentAt === undefined
            ? 'nog niet verstuurd'
            : `${momentText(dailyReportSentAt, now).replace(/ (\d\d:\d\d)$/u, ' om $1')} verstuurd`}
        </Item>
      </List>
    </Card>
  )
}

function UsageItem({ figure, name, now }: { figure: Figure<UsageValue>; name: string; now: Date }) {
  const current = figure.failed ? undefined : figure.known?.value

  return (
    <List.Item>
      <Text style={rowStyle}>
        <Text as="span">{name}</Text> <Text as="span">{figureText(figure, now, 'niet te meten', usageText)}</Text>
      </Text>
      {current && (
        <SplitBar
          parts={[
            { count: current.used, tone: 'ours' },
            { count: Math.max(0, current.limit - current.used), tone: 'theirs' },
          ]}
        />
      )}
    </List.Item>
  )
}
