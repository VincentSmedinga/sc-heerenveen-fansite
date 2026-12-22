import type { ReactNode } from 'react'

import { Card, DataTable, type DataTableTextRow, Heading, Link, Text, Time } from '@fansite/design-system'
import { formatNumber } from '@fansite/design-system/number'
import { homeFirst } from '@fansite/design-system/score'

import type { MatchPage } from './match-pages'
import type { AllMatch } from './matches'

import { matchMoment } from './match-format'
import { matchPageKey } from './match-pages'
import { listOf } from './match-search'
import { milestonesCard } from './matchShortcuts'
import { imageCredit } from './MatchViews'
import { type Milestone, milestoneName, milestoneShortName, type NextMilestone, nextMilestoneName } from './milestones'

type Cell = DataTableTextRow['cells'][number]

/** A grey line under the match in its cell: its day, or the season of an unknown match. */
const Below = ({ children }: { children: ReactNode }) => (
  <Text appearance="meta" as="span" className="hf-data-table-secondary">
    {children}
  </Text>
)

/** A score, such as `2–1`, on one line: a narrow table would break it after its dash. */
const Score = ({ first, second }: { first: number; second: number }) => (
  <Text as="span" className="hf-data-table-whole">{`${first}–${second}`}</Text>
)

/**
 * The card "Mijlpalen" of the theme page Historie (#1824): a row for each round number of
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

  return (
    <Card aria-labelledby={milestonesCard.id} shareable={imageCredit(true, { since }, matches)}>
      <Heading anchor id={milestonesCard.id} level={2}>
        {milestonesCard.name}
      </Heading>
      <DataTable
        appearance="text"
        caption={`De mijlpalen van sc Heerenveen in de Eredivisie sinds ${since}: de wedstrijd waarin we een rond aantal wedstrijden, overwinningen of doelpunten bereikten`}
        columns={['Mijlpaal', 'Wedstrijd']}
        rows={rows.map((row) => ({
          cells: [cellOf(row, matchPages, now)],
          header: milestoneShortName(row.kind, row.number),
        }))}
        // The rows stand in the order of the card: the matches, the wins and the goals.
        sortable={false}
      />
      {next === undefined ? null : (
        <Text>{`Volgende: ${nextMilestoneName(next.kind, next.number)}, nog ${formatNumber(next.remaining)} te gaan.`}</Text>
      )}
      <Text appearance="meta">
        {`Alleen de Eredivisie sinds ${since} telt, ook bij een andere keuze.${firstDivision.length === 0 ? '' : ` In ${listOf(firstDivision)} speelden we in de Eerste divisie.`}`}
      </Text>
    </Card>
  )
}

/**
 * The cell of a row after its header: the match, with the day it was played in a grey line
 * under it. The match is a link to its page when it has one; a screen reader also hears which
 * milestone it is, because the words of two rows can be alike. A season that doesn't have all
 * its matches has no match: the cell says so, and names the season in the grey line.
 */
function cellOf(
  { kind, match, number, season }: Milestone,
  matchPages: ReadonlyMap<string, MatchPage>,
  now: Date,
): Cell {
  if (match === undefined) {
    return (
      <>
        We kennen de wedstrijd niet
        <Below>{`Seizoen ${season}`}</Below>
      </>
    )
  }

  const href = matchPages.get(matchPageKey(match))?.href
  const result = <Result {...match} />
  const { dateTime, time } = matchMoment(match, now)

  return (
    <>
      {href === undefined ? (
        result
      ) : (
        <Link href={href}>
          {result}
          <Text as="span" className="hf-visually-hidden">{`, ${milestoneName(kind, number)}`}</Text>
        </Link>
      )}
      <Below>
        <Time dateTime={dateTime}>{time}</Time>
      </Below>
    </>
  )
}

/**
 * The opponent and the score, the home club first, with "uit" before the score of an away match
 * (#2374). Only a match with both scores counts.
 */
function Result({ goalsAgainst, goalsFor, home, neutral, opponent }: AllMatch) {
  const [first, second] = homeFirst(home, goalsFor, goalsAgainst)

  // Some names from Wikipedia end with an asterisk, which would read as a footnote.
  return (
    <>
      {`${opponent.replace(/\s*\*$/u, '')} ${home || neutral ? '' : 'uit '}`}
      <Score first={first ?? 0} second={second ?? 0} />
    </>
  )
}
