import { Card, DescriptionList, Heading, Link, Text } from '@fansite/design-system'

import type { CareerMatch } from './player-seasons'

import { milestoneMatchText, type PlayerMilestones, shortDayText } from './player-milestones'

/** The id of the heading that names the card. */
export const playerMilestonesCardId = 'mijlpalen'

/**
 * The card "Mijlpalen" of the page of a player (#2475): his debut, first start, first goal or
 * clean sheet and last match, as far as they are certain (see `playerMilestonesOf`), with a
 * line under it that says which of them are missing. `matchHref` gives the page of a match, or
 * `undefined` for a match that has none, which is then plain text.
 */
export function PlayerMilestonesCard({
  matchHref,
  milestones,
}: {
  matchHref: (match: CareerMatch) => string | undefined
  milestones: PlayerMilestones
}) {
  return (
    <Card aria-labelledby={playerMilestonesCardId} surface="soft">
      <Heading id={playerMilestonesCardId} level={2}>
        Mijlpalen
      </Heading>
      <DescriptionList long>
        {milestones.rows.map((row) => (
          <DescriptionList.Item key={row.term} term={row.term}>
            {'match' in row ? <MatchValue href={matchHref(row.match)} match={row.match} /> : row.text}
          </DescriptionList.Item>
        ))}
      </DescriptionList>
      {milestones.note === undefined ? null : <Text appearance="meta">{milestones.note}</Text>}
    </Card>
  )
}

/** The day, and then the match: "22 aug 1998 · Vitesse uit 3–0". */
function MatchValue({ href, match }: { href: string | undefined; match: CareerMatch }) {
  const text = milestoneMatchText(match)

  return (
    <>
      {shortDayText(match.matchDate)} · {href === undefined ? text : <Link href={href}>{text}</Link>}
    </>
  )
}
