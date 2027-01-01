import type { Metadata } from 'next'

import { Card, DataTable, Heading, Link, List, Page, tableLegend, Text } from '@fansite/design-system'
import { formatNumber } from '@fansite/design-system/number'

import { dataAreas } from '#src/beheer/areas'
import { readSeasonRows, readWorkLists, seasonColumns, type SeasonRow, type SquadWord } from '#src/beheer/data-overview'
import { compact } from '#src/beheer/density'
import { readMatchGaps, seasonTablePath } from '#src/beheer/quality-table'
import { requireRole } from '#src/beheer/require-role'
import { readWeekWork } from '#src/beheer/week-work'
import { getDatabase } from '#src/database'

// Render on each request: who is logged in and what the database holds are not known when the
// site is built.
export const dynamic = 'force-dynamic'

export const metadata: Metadata = { robots: { follow: false, index: false }, title: 'Gegevens' }

/** The letter for a squad on a phone, and what the table sorts on. */
const squads: Record<SquadWord, { letter: string; order: number }> = {
  Bijna: { letter: 'B', order: 2 },
  Compleet: { letter: 'C', order: 3 },
  Deels: { letter: 'D', order: 1 },
}

const legend = tableLegend([
  { abbreviation: 'Sel:', name: 'selectie, C compleet, B bijna, D deels' },
  ...seasonColumns.map(({ letter, name }) => ({ abbreviation: letter, name })),
])

// A row of the card Deze week: the words, and the number at the end.
const weekRowStyle = { display: 'flex', gap: 'var(--hf-space-m)', justifyContent: 'space-between' } as const

// Voetbal › Gegevens (issue 3061): the lists of what is missing, what the editors changed this
// week, and for each season since 1990/91 how many matches miss each thing.
export default async function DataPage() {
  await requireRole('owner', 'editor')

  const { db } = getDatabase()
  const matchGaps = await readMatchGaps(db)
  const lists = await readWorkLists(db, matchGaps)
  const week = await readWeekWork(db)
  const seasons = await readSeasonRows(db, matchGaps)

  return (
    <Page.Main areas={dataAreas} className={compact} columns="equal">
      <Page.Cell area="head">
        <Heading level={1}>Gegevens</Heading>
        <Text appearance="intro">Wat we van elk seizoen hebben, en wat er nog ontbreekt.</Text>
      </Page.Cell>
      <Page.Cell area="lists">
        <Card aria-labelledby="werklijsten-kop">
          <Heading id="werklijsten-kop" level={2}>
            Werklijsten
          </Heading>
          <List lines role="list">
            {lists.map(({ href, name, note }) => (
              <List.Item key={href}>
                <Link href={href}>{name}</Link>
                <Text appearance="meta">{note}</Text>
              </List.Item>
            ))}
          </List>
        </Card>
      </Page.Cell>
      <Page.Cell area="week">
        <Card aria-labelledby="deze-week-kop">
          <Heading id="deze-week-kop" level={2}>
            Deze week
          </Heading>
          {week.length === 0 ? (
            <Text>Deze week is er nog niets aangepast.</Text>
          ) : (
            <>
              <Text appearance="meta">Wat de redactie aanpaste, volgens het beheerlog.</Text>
              <List lines role="list">
                {week.map(({ kind, total }) => (
                  <List.Item key={kind} style={weekRowStyle}>
                    <Text as="span">{kind}</Text> <Text as="span">{formatNumber(total)}</Text>
                  </List.Item>
                ))}
              </List>
            </>
          )}
        </Card>
      </Page.Cell>
      <Page.Cell area="main">
        <Card aria-labelledby="per-seizoen-kop">
          <Heading id="per-seizoen-kop" level={2}>
            Per seizoen
          </Heading>
          <Text appearance="meta">Het aantal wedstrijden waarvan het ontbreekt. ✓ is compleet.</Text>
          <Text appearance="meta">{legend}</Text>
          <DataTable
            appearance="text"
            caption="Wat er per seizoen ontbreekt, in wedstrijden, het nieuwste seizoen bovenaan"
            columns={[
              { date: true, name: 'Seizoen' },
              { abbreviation: 'Sel', name: 'Selectie' },
              // Narrow columns, as in the quality tables, so the table fits a phone.
              ...seasonColumns.map(({ letter, name }) => ({ abbreviation: letter, mark: true, name })),
            ]}
            rows={seasons.map(seasonRow)}
          />
        </Card>
      </Page.Cell>
    </Page.Main>
  )
}

function seasonRow({ counts, season, squad }: SeasonRow) {
  return {
    cells: [
      {
        content: (
          <>
            <Text aria-hidden="true" as="span" className="hf-data-table-short">
              {squads[squad].letter}
            </Text>
            <Text as="span" className="hf-data-table-long">
              {squad}
            </Text>
          </>
        ),
        sortValue: squads[squad].order,
      },
      ...seasonColumns.map(({ key, without }) => {
        const total = counts[key]

        return {
          content:
            total === 0 ? (
              <>
                <Text appearance="meta" aria-hidden="true" as="span">
                  ✓
                </Text>
                <Text as="span" className="hf-visually-hidden">
                  niets
                </Text>
              </>
            ) : (
              <Link href={seasonTablePath(season, key)}>
                {formatNumber(total)}
                <Text as="span" className="hf-visually-hidden">
                  {' '}
                  {total === 1 ? 'wedstrijd' : 'wedstrijden'} van {season} {without}
                </Text>
              </Link>
            ),
          sortValue: total,
        }
      }),
    ],
    // The season is short on a phone, as the table says in its first column.
    display: (
      <Link href={seasonTablePath(season)}>
        <Text as="span" className="hf-visually-hidden">
          Kwaliteit van{' '}
        </Text>
        <Text aria-hidden="true" as="span" className="hf-data-table-short">
          {season.slice(2)}
        </Text>
        <Text as="span" className="hf-data-table-long">
          {season}
        </Text>
      </Link>
    ),
    header: season,
    sortHeader: season,
  }
}
