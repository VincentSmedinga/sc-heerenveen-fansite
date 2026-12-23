import { type ComponentPropsWithoutRef, useId } from 'react'

import { Card } from '../card/Card'
import { classNames } from '../classNames'
import { Heading } from '../heading/Heading'
import { List } from '../list/List'

export type RoundResultsMatch = {
  /** The away club, as the league table writes it. */
  awayClub: string
  awayGoals: number
  /** The home club, as the league table writes it. */
  homeClub: string
  homeGoals: number
}

export type RoundResultsProps = Omit<ComponentPropsWithoutRef<'section'>, 'children' | 'title'> & {
  /** The id of the heading, for a link to the card. Made up when left out. */
  headingId?: string
  /** The matches, in the order of the round: by day, then by the home club. */
  matches: readonly RoundResultsMatch[]
  /** The line under the list, such as `Nog 4 wedstrijden te spelen.`, or nothing. */
  note?: string | undefined
  /** The heading, such as `Speelronde 14`. */
  title: string
}

/**
 * The results of the other matches of a round of the league, in a white card: the home club,
 * the score and the away club of each, without the colours of an outcome, because the matches
 * are not ours. The rows are in the small text, and have the score in the middle, like the
 * head of a match. In a card
 * narrower than 15em inside, the row is one line of running text, and only the score keeps
 * together. A screen reader hears the home club, the away club and the score, in words. Leave
 * the card out when there is no match to show.
 */
export const RoundResults = ({ className, headingId, matches, note, title, ...props }: RoundResultsProps) => {
  const madeUpId = useId()
  const id = headingId ?? madeUpId

  return (
    <Card aria-labelledby={id} className={classNames('hf-round-results', className)} {...props}>
      <Heading id={id} level={2}>
        {title}
      </Heading>
      <List className="hf-round-results-list" plain role="list">
        {matches.map(({ awayClub, awayGoals, homeClub, homeGoals }) => (
          <List.Item className="hf-round-results-match" key={`${homeClub}|${awayClub}`}>
            {/* The spaces keep the parts apart in the running line; the grid ignores them. */}
            <span aria-hidden="true" className="hf-round-results-row">
              <span className="hf-round-results-home">{homeClub}</span>{' '}
              <span className="hf-round-results-score">{`${homeGoals}–${awayGoals}`}</span>{' '}
              <span className="hf-round-results-away">{awayClub}</span>
            </span>
            <span className="hf-visually-hidden">{`${homeClub} tegen ${awayClub}, uitslag ${homeGoals} tegen ${awayGoals}`}</span>
          </List.Item>
        ))}
      </List>
      {note === undefined ? null : <p className="hf-meta">{note}</p>}
    </Card>
  )
}
