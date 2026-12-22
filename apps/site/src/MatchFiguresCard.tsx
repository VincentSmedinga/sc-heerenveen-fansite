import { Card, Heading, MatchFigures, type MatchFiguresRow, Text } from '@fansite/design-system'
import { homeFirst } from '@fansite/design-system/score'

import { ourClub } from '#src/match-page'

/**
 * The card Cijfers of the page of a match: the figures of the two clubs, the home club on the
 * left, sc Heerenveen always in blue. The source is not in the card but in the fold at the end
 * of the page.
 */
export function MatchFiguresCard({
  home,
  opponent,
  rows,
}: {
  /** Whether sc Heerenveen plays at home. */
  home: boolean
  opponent: string
  rows: readonly MatchFiguresRow[]
}) {
  const ours = { name: ourClub, tone: 'ours' } as const
  const theirs = { name: opponent, tone: 'theirs' } as const
  const [atHome, away] = homeFirst(home, ours, theirs)

  return (
    <Card aria-labelledby="cijfers">
      <Heading id="cijfers" level={2}>
        Cijfers
      </Heading>
      <Text>Over de hele wedstrijd.</Text>
      <MatchFigures away={away} home={atHome} rows={rows} />
    </Card>
  )
}
