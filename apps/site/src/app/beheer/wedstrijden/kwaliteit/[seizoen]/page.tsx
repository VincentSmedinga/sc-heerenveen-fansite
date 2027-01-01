import type { Metadata } from 'next'

import { countWaitingFieldDifferences } from '@fansite/db/player-field-differences'
import { countWaitingStatDifferences } from '@fansite/db/player-stat-differences'
import { seasonOf } from '@fansite/db/season'
import { firstCoverageSeason, seasonsBetween } from '@fansite/db/season-coverage'
import { Card, DataTable, Heading, Link, Notice, Page, Strong, Text } from '@fansite/design-system'
import { formatNumber } from '@fansite/design-system/number'
import { notFound } from 'next/navigation'

import { gapLegend, gapTableColumns, matchGapRow } from '#src/app/beheer/gap-table'
import { listPath as playersListPath } from '#src/app/beheer/spelers/paths'
import { adminAreas } from '#src/beheer/areas'
import { compact } from '#src/beheer/density'
import { linkRow } from '#src/beheer/link-row'
import { plural } from '#src/beheer/plural'
import { fieldDifferencesPath, matchQualityPath, seasonHasPlayers, statDifferencesPath } from '#src/beheer/quality'
import {
  gapColumns,
  isGapColumn,
  isMatchLack,
  matchLacks,
  misses,
  readMatchGaps,
  seasonTablePath,
} from '#src/beheer/quality-table'
import { requireRole } from '#src/beheer/require-role'
import { getDatabase } from '#src/database'
import { seasonFromSlug } from '#src/seasons'

// Render on each request: who is logged in and what the database holds are not known when the
// site is built.
export const dynamic = 'force-dynamic'

export const metadata: Metadata = { robots: { follow: false, index: false }, title: 'Kwaliteit van een seizoen' }

type Props = {
  params: Promise<{ seizoen: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

/**
 * The matches of one season that miss something (issue 1163), the oldest first, in a table for
 * each competition with a column for each part of a match. A sign in a cell leads to where the
 * gap is filled in. `kolom` keeps the matches with a gap in one column, or the matches that
 * lack the cards, the attendance or the referee (issue 3061). An address that names
 * no season since 1990/91 says "niet gevonden".
 */
export default async function SeasonQualityPage({ params, searchParams }: Props) {
  await requireRole('owner', 'editor')

  const season = seasonFromSlug((await params).seizoen)
  const seasons = seasonsBetween(firstCoverageSeason, seasonOf(new Date()))

  if (season === undefined || !seasons.includes(season)) {
    notFound()
  }

  const { gedaan, kolom } = await searchParams
  const column = isGapColumn(kolom) || isMatchLack(kolom) ? kolom : undefined
  const { db } = getDatabase()
  const all = await readMatchGaps(db, season)
  const withGaps = all.filter((match) =>
    column === undefined ? Object.keys(match.gaps).length > 0 : misses(match, column),
  )
  const competitions = [...new Set(withGaps.map((match) => match.competition))]
  const differing = (await countWaitingStatDifferences(db)).get(season) ?? 0
  const edited = (await countWaitingFieldDifferences(db)).get(season) ?? 0
  const withoutPlayers =
    withGaps.some((match) => match.gaps.doelpunten !== undefined && match.gaps.doelpunten.sign !== '?') &&
    !(await seasonHasPlayers(db, season))
  const index = seasons.indexOf(season)
  const earlier = seasons[index - 1]
  const later = seasons[index + 1]
  const back = seasonTablePath(season, column)
  const columnName = gapColumns.find(({ key }) => key === column)?.name
  const lackName = matchLacks.find(({ key }) => key === column)?.name
  // What follows "missen" in the intro and the captions, and what "Alles compleet" is about.
  const missed = lackName ?? (columnName === undefined ? 'gegevens' : `gegevens in de kolom ${columnName}`)
  const within = lackName === undefined ? (columnName === undefined ? '' : ` in de kolom ${columnName}`) : ''

  return (
    <Page.Main areas={adminAreas} className={compact}>
      <Page.Cell area="head">
        <Text>
          <Link href={matchQualityPath} icon="arrow-left">
            Kwaliteit van wedstrijden
          </Link>
        </Text>
        <Heading level={1}>{season}</Heading>
        <Text appearance="intro">
          {withGaps.length === 0
            ? lackName === undefined
              ? `Alles compleet${within}.`
              : `Geen enkele wedstrijd mist ${lackName}.`
            : `${formatNumber(withGaps.length)} van de ${plural(all.length, 'wedstrijd', 'wedstrijden')} ${withGaps.length === 1 ? 'mist' : 'missen'} ${missed}.`}
        </Text>
        <Text>
          {earlier === undefined ? null : <Link href={seasonTablePath(earlier, column)}>Vorig seizoen</Link>}
          {earlier !== undefined && later !== undefined ? ' · ' : null}
          {later === undefined ? null : <Link href={seasonTablePath(later, column)}>Volgend seizoen</Link>}
          {column === undefined ? null : (
            <>
              {' · '}
              <Link href={seasonTablePath(season)}>Alle kolommen</Link>
            </>
          )}
        </Text>
        {differing + edited === 0 ? null : (
          <Text style={linkRow}>
            {differing === 0 ? null : (
              <Link href={statDifferencesPath(season)}>
                {plural(differing, 'spelerscijfer verschilt', 'spelerscijfers verschillen')}
              </Link>
            )}
            {edited === 0 ? null : (
              <Link href={fieldDifferencesPath(season)}>
                {plural(edited, 'spelersgegeven verschilt', 'spelersgegevens verschillen')}
              </Link>
            )}
          </Text>
        )}
      </Page.Cell>
      <Page.Cell area="main">
        {gedaan === 'kolom-compleet' ? (
          <Notice>
            <Strong>Opgeslagen.</Strong> Er is geen andere wedstrijd van {season} die dit gegeven mist.
          </Notice>
        ) : null}
        {withoutPlayers ? (
          <Text>
            Het seizoen {season} heeft nog geen enkele speler, dus je kunt bij de doelpunten niemand kiezen. Voeg eerst
            de spelers toe: <Link href={playersListPath(season)}>naar de spelers van {season}</Link>.
          </Text>
        ) : null}
        {withGaps.length === 0 ? null : <Text appearance="meta">{gapLegend}</Text>}
        {competitions.map((competition) => {
          const rows = withGaps.filter((match) => match.competition === competition)
          const id = `competitie-${competition.toLowerCase().replaceAll(/[^a-z0-9]+/gu, '-')}`

          return (
            <Card aria-labelledby={id} key={competition}>
              <Heading id={id} level={2}>
                {competition}
              </Heading>
              <Text appearance="meta">
                {plural(rows.length, 'wedstrijd', 'wedstrijden')}{' '}
                {lackName === undefined ? 'met ontbrekende gegevens' : `zonder ${lackName.replace(/^de /u, '')}`}
              </Text>
              <DataTable
                appearance="text"
                caption={`Wedstrijden van ${competition} in ${season} ${lackName === undefined ? `met ontbrekende gegevens${within}` : `zonder ${lackName.replace(/^de /u, '')}`}, de oudste bovenaan`}
                columns={gapTableColumns({ date: true, name: 'Wedstrijd' })}
                rows={rows.map((match) => matchGapRow(match, back))}
              />
            </Card>
          )
        })}
      </Page.Cell>
    </Page.Main>
  )
}
