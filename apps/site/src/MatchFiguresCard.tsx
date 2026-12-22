import { Card, Heading, MatchFigures, type MatchFiguresRow, Text } from '@fansite/design-system'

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

  return (
    <Card aria-labelledby="cijfers">
      <Heading anchor id="cijfers" level={2}>
        Cijfers
      </Heading>
      <Text>Over de hele wedstrijd.</Text>
      <MatchFigures away={home ? theirs : ours} home={home ? ours : theirs} rows={rows} />
    </Card>
  )
}
