import type { ReactNode } from 'react'

import { seasonOf } from '@fansite/db/season'
import { Card, DataTable, type DataTableTextRow, Heading, Link, ShortMatch, Text, Time } from '@fansite/design-system'
import { formatNumber } from '@fansite/design-system/number'

import type { MatchPage } from './match-pages'
import type { AllMatch } from './matches'

import { DataLine, whateverChosen } from './DataLine'
import { matchMoment } from './match-format'
import { matchPageKey } from './match-pages'
import { listOf } from './match-search'
import { milestonesCard, resultsCardOf } from './matchShortcuts'
import { imageCredit } from './MatchViews'
import { type Milestone, milestoneName, milestoneShortName, type NextMilestone, nextMilestoneName } from './milestones'
import { matchesPath } from './season-page'
import { seasonAddress } from './seasons'
import { shortMatchProps } from './short-match-props'

type Cell = DataTableTextRow['cells'][number]

/** A grey line under the match in its cell: its day, or the season of an unknown match. */
const Below = ({ children }: { children: ReactNode }) => (
  <Text appearance="meta" as="span" className="hf-data-table-secondary">
    {children}
  </Text>
)

/**
 * The card "Mijlpalen" of the theme page Records (#1824): a row for each round number of
 * matches, wins and goals in the Eredivisie that we have reached, in the order of the card,
 * with the match in which we reached it and its day in a grey line under it. A row says only
 * the number and what it counts, such as "1.000e wedstrijd" (#1998). Under the table one line
 * says which milestone is next and how many are still to go, and one says that only the
 * Eredivisie since `since` counts, whatever the choice of the page, and which seasons we
 * played in the Eerste divisie. `since` is the first season in the table of the Eredivisie.
 * Without a row there is no card.
 */
export function MilestonesCard({
  firstDivision,
  matches,
  matchPages,
  next,
  now,
  rows,
  since,
}: {
  /** The seasons in the Eerste divisie, which don't count. */
  firstDivision: readonly string[]
  /** Our matches of every season, for the credit of the image. */
  matches: readonly AllMatch[]
  /** The pages of the matches of the rows, by `matchPageKey`. */
  matchPages: ReadonlyMap<string, MatchPage>
  next: NextMilestone | undefined
  now: Date
  rows: readonly Milestone[]
  since: string
}) {
  if (rows.length === 0) {
    return null
  }

  // A season without a match of ours has no page to link to.
  const seasons = new Set(matches.map((match) => match.season))

  return (
    <Card aria-labelledby={milestonesCard.id} shareable={imageCredit(true, { since }, matches)} surface="soft">
      <Heading anchor id={milestonesCard.id} level={2}>
        {milestonesCard.name}
      </Heading>
      <DataTable
        appearance="text"
        caption={`De mijlpalen van sc Heerenveen in de Eredivisie sinds ${since}: de wedstrijd waarin we een rond aantal wedstrijden, zeges of doelpunten bereikten`}
        columns={['Mijlpaal', 'Wedstrijd']}
        rows={rows.map((row) => ({
          cells: [cellOf(row, matchPages, now, seasons)],
          header: milestoneShortName(row.kind, row.number),
        }))}
        // The rows stand in the order of the card: the matches, the wins and the goals.
        sortable={false}
      />
      {next === undefined ? null : (
        <Text>{`Volgende: ${nextMilestoneName(next.kind, next.number)}, nog ${formatNumber(next.remaining)} te gaan.`}</Text>
      )}
      <DataLine
        limits={whateverChosen(`alleen de Eredivisie sinds ${since}`)}
        missing={[firstDivision.length > 0 && `In ${listOf(firstDivision)} speelden we in de Eerste divisie.`]}
      />
    </Card>
  )
}

/**
 * The cell of a row after its header: the match, with the day it was played in a grey line
 * under it. The match is a link to its page when it has one; a screen reader also hears which
 * milestone it is, because the words of two rows can be alike. A season that doesn't have all
 * its matches has no match: the cell says so, and names the season in the grey line, as a
 * link to its matches.
 */
function cellOf(
  { kind, match, number, season }: Milestone,
  matchPages: ReadonlyMap<string, MatchPage>,
  now: Date,
  seasons: ReadonlySet<string>,
): Cell {
  if (match === undefined) {
    return (
      <>
        We kennen de wedstrijd niet
        <Below>
          {'Seizoen '}
          {seasons.has(season) ? (
            // The milestones count the Eredivisie, whose results have the anchor `uitslagen`.
            <Link href={`${seasonAddress(matchesPath, season, seasonOf(now))}#${resultsCardOf('Eredivisie').id}`}>
              <Text as="span" className="hf-visually-hidden">
                Wedstrijden van{' '}
              </Text>
              {season}
            </Link>
          ) : (
            season
          )}
        </Below>
      </>
    )
  }

  const { dateTime, time } = matchMoment(match, now)

  return (
    <>
      <ShortMatch
        {...shortMatchProps(match)}
        href={matchPages.get(matchPageKey(match))?.href}
        linkContext={milestoneName(kind, number)}
      />
      <Below>
        <Time dateTime={dateTime}>{time}</Time>
      </Below>
    </>
  )
}
