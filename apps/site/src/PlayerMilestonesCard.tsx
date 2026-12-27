import { Card, DescriptionList, Heading, ShortMatch } from '@fansite/design-system'

import type { CareerMatch } from './player-seasons'

import { DataLine, whateverChosen } from './DataLine'
import { MatchThenDay } from './MatchThenDay'
import { type PlayerMilestones, shortDayText } from './player-milestones'
import { shortMatchProps } from './short-match-props'

/** The id of the heading that names the card. */
export const playerMilestonesCardId = 'mijlpalen'

/**
 * The card "Mijlpalen" of the page of a player (#2475): his debut, first start, first goal or
 * clean sheet and last match, as far as they are certain (see `playerMilestonesOf`), with a
 * line under it that says which of them are missing. `matchHref` gives the page of a match, or
 * `undefined` for a match that has none, which is then plain text.
 */
export function PlayerMilestonesCard({
  hasChoice = false,
  matchHref,
  milestones,
}: {
  /** Whether the page has a choice of competition, which this card does not follow. */
  hasChoice?: boolean
  matchHref: (match: CareerMatch) => string | undefined
  milestones: PlayerMilestones
}) {
  return (
    <Card aria-labelledby={playerMilestonesCardId} surface="soft">
      <Heading id={playerMilestonesCardId} level={2}>
        Mijlpalen
      </Heading>
      <DescriptionList stacked>
        {milestones.rows.map((row) => (
          <DescriptionList.Item key={row.term} term={row.term}>
            {'match' in row ? <MatchValue href={matchHref(row.match)} match={row.match} /> : row.text}
          </DescriptionList.Item>
        ))}
      </DescriptionList>
      <DataLine limits={hasChoice ? whateverChosen('alle competities') : []} missing={[milestones.note]} />
    </Card>
  )
}

/** The match, and then the day: "Vitesse uit 3–0 · 22 aug 1998". */
function MatchValue({ href, match }: { href: string | undefined; match: CareerMatch }) {
  return (
    <MatchThenDay date={match.matchDate} day={shortDayText(match.matchDate)}>
      <ShortMatch {...shortMatchProps(match)} href={href} />
    </MatchThenDay>
  )
}
