import { DataTable, Text } from '@fansite/design-system'

import type { FourPoints, MatchStanding } from '#src/fans/fjouwer-points'

import { pointsText } from '#src/fans/fjouwer-form'
import { LastRoundCard, MatchLine } from '#src/fans/GameCards'

/** The points of each fan at one match, by their number, for the column "Ronde" of "Stand". */
export const roundPointsOf = (standing: MatchStanding | undefined): ReadonlyMap<number, number> =>
  new Map([...(standing?.places ?? [])].map(([supporterId, { points }]) => [supporterId, points]))

/**
 * The card "Vorige ronde" of Fjouwer (#2269): the last match of which the fan had a four, with
 * what each of the four brought. While the report is not finished it says so.
 */
export function LastRound({ item, now }: { item: FourPoints; now: Date }) {
  const { match } = item

  return (
    <LastRoundCard game="fjouwer">
      {match.status === 'played' && match.goalsFor !== null && match.goalsAgainst !== null ? (
        <MatchLine match={{ ...match, goalsAgainst: match.goalsAgainst, goalsFor: match.goalsFor }} now={now} played />
      ) : null}
      {item.ready ? (
        <DataTable
          caption="Je vier bij de vorige ronde"
          columns={['Speler', 'Punten']}
          rows={item.rows.map((row) => ({ cells: [pointsText(row.points.total)], header: row.name }))}
          sortable={false}
        />
      ) : (
        <Text>{`Jouw vier: ${item.names.join(', ')}. De punten staan er als het verslag af is.`}</Text>
      )}
    </LastRoundCard>
  )
}
