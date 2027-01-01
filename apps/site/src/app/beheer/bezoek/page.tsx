import type { Metadata } from 'next'

import { yesterdayOf } from '@fansite/db/day-figures'
import { type VisitsValue } from '@fansite/db/site-status'
import { BarChart, Card, DataTable, Disclosure, Heading, Link, List, Page, Text } from '@fansite/design-system'
import { formatNumber } from '@fansite/design-system/number'

import { visitsAreas } from '#src/beheer/areas'
import { compact } from '#src/beheer/density'
import { requireRole } from '#src/beheer/require-role'
import { type Figure, momentText, staleAfterMs } from '#src/beheer/site-status-page'
import { readFanDays, readVisitsFigure } from '#src/beheer/visits-page'
import { getDatabase } from '#src/database'

// Render on each request: who is logged in and what the database holds are not known when the
// site is built.
export const dynamic = 'force-dynamic'

export const metadata: Metadata = { robots: { follow: false, index: false }, title: 'Bezoek' }

/** How many days the chart shows on a wide screen, and on a narrow one. */
const wideDays = 13
const narrowDays = 7

const dayFormat = (options: Intl.DateTimeFormatOptions) => {
  const format = new Intl.DateTimeFormat('nl-NL', { ...options, timeZone: 'UTC' })

  return (date: string) => format.format(new Date(`${date}T12:00:00Z`))
}

const weekday = dayFormat({ weekday: 'short' })
const dayNumber = dayFormat({ day: 'numeric' })
const dayAndMonth = dayFormat({ day: 'numeric', month: 'long' })

/** "do 31", on one line: the text at the end of a chart has little room to its side. */
const weekdayAndNumber = (date: string) => `${weekday(date)}\u00a0${dayNumber(date)}`

/** "do 31 december". */
const dayText = (date: string) => `${weekday(date)} ${dayAndMonth(date)}`

/** A row of the most viewed pages: the path at the start and its number at the end. */
const rowStyle = {
  columnGap: 'var(--hf-space-m)',
  display: 'flex',
  flexWrap: 'wrap',
  justifyContent: 'space-between',
  overflowWrap: 'anywhere',
} as const

type Days = { date: string; visitors: number }[]

// Site › Bezoek (issue 3066): the visitors and the fans of the last days, for the owner only.
export default async function VisitsPage() {
  await requireRole('owner')

  const now = new Date()
  const { db } = getDatabase()
  const visits = await readVisitsFigure(db)
  const fans = await readFanDays(db, now)
  const value = visits.known?.value
  const known = value?.configured ? value : undefined

  return (
    <Page.Main areas={visitsAreas} className={compact} columns="equal">
      <Page.Cell area="head">
        <Heading level={1}>Bezoek</Heading>
        <Text appearance="intro">{status(visits, now)}</Text>
      </Page.Cell>
      {known && (
        <>
          <Page.Cell area="days">
            <DaysCard days={known.days} />
          </Page.Cell>
          <Page.Cell area="pages">
            <PagesCard
              // The pages are those of the newest day that was read.
              day={known.days.at(-1)?.date === yesterdayOf(now).date ? undefined : known.days.at(-1)?.date}
              pages={known.pages}
            />
          </Page.Cell>
        </>
      )}
      <Page.Cell area="fans">
        <Card aria-labelledby="fans-kop">
          <Heading id="fans-kop" level={2}>
            Fans per dag
          </Heading>
          <DataTable
            caption="Nieuwe fans en inzendingen in de spellen per dag, de nieuwste dag bovenaan"
            columns={['Dag', 'Nieuw', 'Spellen']}
            rows={fans.days.map(({ date, entries, newFans }) => ({
              cells: [newFans, entries],
              header: dayText(date),
            }))}
          />
          <Text appearance="meta">{`${formatNumber(fans.total)} ${fans.total === 1 ? 'fan' : 'fans'} in totaal.`}</Text>
        </Card>
      </Page.Cell>
    </Page.Main>
  )
}

/** "De laatste zeven dagen.", for the days the chart has: fewer until all of them are read. */
const lastDays = (count: number) =>
  count === 1 ? 'De laatste dag.' : `De laatste ${dayWords[count] ?? formatNumber(count)} dagen.`

const dayWords: Record<number, string> = { [narrowDays]: 'zeven', [wideDays]: 'dertien' }

/**
 * The picture of some days, hidden from a screen reader: the table has the numbers. With
 * `optional` the chart leaves out every second text under the bars where they have no room
 * side by side.
 */
function Chart({ days, optional = false, under }: { days: Days; optional?: boolean; under: (date: string) => string }) {
  return (
    <>
      <BarChart
        axis={{
          labels: days.map(({ date }, index) => ({ at: index + 0.5, optional, text: under(date) })),
        }}
        bars={days.map(({ visitors }) => ({ label: formatNumber(visitors), tone: 'plain', value: visitors }))}
        max={Math.max(1, ...days.map(({ visitors }) => visitors))}
      />
      <Text appearance="meta">{lastDays(days.length)}</Text>
    </>
  )
}

function DaysCard({ days }: { days: Days }) {
  return (
    <Card aria-labelledby="dagen-kop">
      <Heading id="dagen-kop" level={2}>
        Bezoekers per dag
      </Heading>
      <BarChart.ByWidth
        narrow={<Chart days={days.slice(-narrowDays)} optional under={dayNumber} />}
        wide={<Chart days={days.slice(-wideDays)} under={weekdayAndNumber} />}
      />
      <Disclosure summary="De cijfers in een tabel">
        <DataTable
          caption="Bezoekers per dag, de nieuwste dag bovenaan"
          columns={['Dag', 'Bezoekers']}
          rows={days.toReversed().map(({ date, visitors }) => ({ cells: [visitors], header: dayText(date) }))}
        />
      </Disclosure>
    </Card>
  )
}

/** `day` is the day of the pages when that is not yesterday, as after a failure. */
function PagesCard({ day, pages }: { day: string | undefined; pages: { count: number; path: string }[] }) {
  return (
    <Card aria-labelledby="paginas-kop">
      <Heading id="paginas-kop" level={2}>
        {day === undefined ? 'Gisteren meest bekeken' : `Meest bekeken op ${dayAndMonth(day)}`}
      </Heading>
      {pages.length === 0 ? (
        <Text>Er is die dag geen pagina bekeken.</Text>
      ) : (
        <List lines role="list">
          {pages.map(({ count, path }) => (
            <List.Item key={path} style={rowStyle}>
              <Link href={path}>
                {path}
                {path === '/' && (
                  <Text as="span" className="hf-visually-hidden">
                    {' '}
                    (de homepage)
                  </Text>
                )}
              </Link>{' '}
              <Text as="span">{formatNumber(count)}</Text>
            </List.Item>
          ))}
        </List>
      )}
    </Card>
  )
}

/** The line under the heading: where the figures are from, or why there are none. */
function status({ failed, known, tried }: Figure<VisitsValue>, now: Date) {
  if (!tried) return 'De importer heeft het bezoek nog niet opgehaald.'
  if (known && !known.value.configured && !failed) return 'GoatCounter is op deze omgeving niet ingesteld.'

  const moment = known?.value.configured ? momentText(known.at, now).replace(/^vandaag /u, '') : undefined

  if (failed || moment === undefined) {
    const failure = 'De cijfers van GoatCounter waren niet op te halen.'

    return moment === undefined ? failure : `${failure} Dit zijn de cijfers van ${moment}.`
  }

  if (now.getTime() - known!.at.getTime() > staleAfterMs) {
    return `De cijfers zijn van ${moment}. De importer draait mogelijk niet.`
  }

  return `Volgens GoatCounter, zonder cookies. Bijgewerkt ${moment.replace(/(\d\d:\d\d)$/u, 'om $1')}.`
}
