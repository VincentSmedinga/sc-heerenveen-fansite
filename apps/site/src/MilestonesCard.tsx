import { Card, DataTable, type DataTableTextRow, Heading, Link, Text, Time } from '@fansite/design-system'
import { formatNumber } from '@fansite/design-system/number'

import type { MatchPage } from './match-pages'
import type { AllMatch } from './matches'

import { matchMoment } from './match-format'
import { matchPageKey } from './match-pages'
import { listOf } from './match-search'
import { milestonesCard } from './matchShortcuts'
import { imageCredit } from './MatchViews'
import { type Milestone, milestoneName, type NextMilestone, nextMilestoneName } from './milestones'

type Cell = DataTableTextRow['cells'][number]

/** A score, such as `2–1`, on one line: a narrow table would break it after its dash. */
const Score = ({ ours, theirs }: { ours: number; theirs: number }) => (
  <Text as="span" className="hf-data-table-whole">{`${ours}–${theirs}`}</Text>
)

/**
 * The card "Mijlpalen" of the theme page Historie (#1824): a row for each round number of
 * matches, wins and goals in the Eredivisie that we have reached, in the order of the card,
 * with the match in which we reached it. Where the card is narrow, as on a phone, the day
 * waits behind the button Toon meer. Under the table one line says which milestone is next and
 * how many are still to go, and one says that only the Eredivisie counts, whatever the choice
 * of the page, and which seasons we played in the Eerste divisie. `since` is the first season
 * in the table of the Eredivisie. Without a row there is no card.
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
      <DataTable.More about={`kolommen van ${milestonesCard.name}`}>
        <DataTable
          appearance="text"
          caption={`De mijlpalen van sc Heerenveen in de Eredivisie sinds ${since}: de wedstrijd waarin we een rond aantal wedstrijden, overwinningen of doelpunten bereikten`}
          columns={['Mijlpaal', 'Wedstrijd', { more: true, name: 'Wanneer' }]}
          rows={rows.map((row) => ({
            cells: cellsOf(row, matchPages, now),
            header: `${milestoneName(row.kind, row.number)} sinds ${since}`,
          }))}
          // The rows stand in the order of the card: the matches, the wins and the goals.
          sortable={false}
        />
      </DataTable.More>
      {next === undefined ? null : (
        <Text>{`Volgende: ${nextMilestoneName(next.kind, next.number)}, nog ${formatNumber(next.remaining)} te gaan.`}</Text>
      )}
      <Text appearance="meta">
        {`Alleen de Eredivisie telt, ook bij een andere keuze.${firstDivision.length === 0 ? '' : ` In ${listOf(firstDivision)} speelden we in de Eerste divisie.`}`}
      </Text>
    </Card>
  )
}

/**
 * The cells of a row after its header: the match, and when it was played. The match is a link
 * to its page when it has one; a screen reader also hears which milestone it is, because the
 * words of two rows can be alike. A season that doesn't have all its matches has no match: the
 * row says so, and names the season.
 */
function cellsOf(
  { kind, match, number, season }: Milestone,
  matchPages: ReadonlyMap<string, MatchPage>,
  now: Date,
): [Cell, Cell] {
  if (match === undefined) {
    return ['We kennen de wedstrijd niet', `Seizoen ${season}`]
  }

  const href = matchPages.get(matchPageKey(match))?.href
  const result = <Result {...match} />
  const { dateTime, time } = matchMoment(match, now, { withYear: true })

  return [
    href === undefined ? (
      result
    ) : (
      <Link href={href}>
        {result}
        <Text as="span" className="hf-visually-hidden">{`, ${milestoneName(kind, number)}`}</Text>
      </Link>
    ),
    <Time dateTime={dateTime} key="date">
      {time}
    </Time>,
  ]
}

/** The opponent and the score, our goals first. Only a match with both scores counts. */
function Result({ goalsAgainst, goalsFor, opponent }: AllMatch) {
  // Some names from Wikipedia end with an asterisk, which would read as a footnote.
  return (
    <>
      {`${opponent.replace(/\s*\*$/u, '')} `}
      <Score ours={goalsFor ?? 0} theirs={goalsAgainst ?? 0} />
    </>
  )
}
