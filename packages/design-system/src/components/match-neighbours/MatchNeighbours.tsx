import type { ComponentPropsWithoutRef } from 'react'

import { Card } from '../card/Card'
import { classNames } from '../classNames'
import { Link } from '../link/Link'
import { ShortMatch, shortMatchPlace } from '../short-match/ShortMatch'
import { Time } from '../time/Time'

/** The match before or after the one of the page. */
export type MatchNeighbour = MatchNeighbourState & {
  /** The name the opponent had that day, as plain text. */
  club: string
  /** Whether sc Heerenveen played at home: the order of the clubs (`neutral` says more). */
  home: boolean
  /**
   * The address of the page of the match. A match without a page has none, and stands in the
   * card as plain text.
   */
  href?: string
  /** Whether the match was played on neutral ground: it says the stadium instead of "thuis". */
  neutral?: boolean | undefined
  /** The stadium, by its name on the day. It is only said on neutral ground. */
  stadium?: null | string | undefined
}

export type MatchNeighboursProps = Omit<ComponentPropsWithoutRef<'div'>, 'children'> & {
  /** The label of the navigation for a screen reader. */
  label?: string
  /** The match after this one. Leave it out for the last match. */
  next?: MatchNeighbour | undefined
  /** The match before this one. Leave it out for the first match. */
  previous?: MatchNeighbour | undefined
}

/**
 * What the match stands at: its result when it was played, and otherwise a word or a day, with
 * no colour.
 */
export type MatchNeighbourState =
  | {
      /** The goals of the opponent. */
      goalsAgainst: number
      /** The goals of sc Heerenveen, whichever side it played on. */
      goalsFor: number
      /** The penalties scored by the opponent after a shoot-out. */
      penaltiesAgainst?: number
      /** The penalties scored by sc Heerenveen after a shoot-out. */
      penaltiesFor?: number
      state?: never
    }
  | {
      goalsAgainst?: never
      goalsFor?: never
      penaltiesAgainst?: never
      penaltiesFor?: never
      /**
       * The day as a visitor reads it, such as `zo 1 nov`, or a word: `Live`, `Uitgesteld` or
       * `Geannuleerd`.
       */
      state: string
      /** The day in a form a machine reads, such as `2026-11-01`. Leave it out for a word. */
      stateDateTime?: string
    }

/**
 * The line of a match in the card: the club, "thuis", "uit" or on neutral ground the stadium
 * between brackets, and the result in the colour of its outcome (a `ShortMatch`), or the day or
 * a word without a colour.
 * The link around it, if the match has a page, is the one of the side.
 */
function Line({ match }: { match: MatchNeighbour }) {
  if (match.state !== undefined) {
    return (
      <>
        {`${match.club}${shortMatchPlace(match)} `}
        {match.stateDateTime === undefined ? match.state : <Time dateTime={match.stateDateTime}>{match.state}</Time>}
      </>
    )
  }

  return (
    <ShortMatch
      goalsAgainst={match.goalsAgainst}
      goalsFor={match.goalsFor}
      home={match.home}
      neutral={match.neutral}
      opponent={match.club}
      stadium={match.stadium}
      {...(match.penaltiesFor === undefined || match.penaltiesAgainst === undefined
        ? {}
        : { penaltiesAgainst: match.penaltiesAgainst, penaltiesFor: match.penaltiesFor })}
    />
  )
}

/**
 * One side of the card: the arrow in front for the previous match and behind for the next one.
 * The words "Vorige wedstrijd: " and "Volgende wedstrijd: " are only for a screen reader.
 */
function Side({ match, side }: { match: MatchNeighbour | undefined; side: 'next' | 'previous' }) {
  if (match === undefined) {
    return null
  }

  const word = side === 'next' ? 'Volgende wedstrijd: ' : 'Vorige wedstrijd: '
  const line = (
    <>
      <span className="hf-visually-hidden">{word}</span>
      <Line match={match} />
    </>
  )

  return (
    <li className="hf-match-neighbours-item" data-side={side}>
      {match.href === undefined ? (
        <span>{line}</span>
      ) : (
        <Link href={match.href} icon={side === 'next' ? 'arrow-right' : 'arrow-left'}>
          {line}
        </Link>
      )}
    </li>
  )
}

/**
 * The links to the match before and the match after the one of the page, at the bottom of its
 * main column, in a transparent Card: "Testdorp FC thuis 2–1" with the arrow in front and
 * "Voorbeeld United uit 1–1" with the arrow behind. A screen reader hears "Vorige wedstrijd: "
 * or "Volgende wedstrijd: " before the club. A match with a result is a `ShortMatch`: the
 * result has the home club first and the colour of the outcome for sc Heerenveen, and the
 * outcome in words follows it for a screen reader; a match that is not played shows its day,
 * "Live", "Uitgesteld" or "Geannuleerd". A match without a page is plain text. From 30 rem of
 * room the two stand next to each other, the previous at the left and the next at the right,
 * and below it they stand under each other.
 */
export const MatchNeighbours = ({
  className,
  label = 'Vorige en volgende wedstrijd',
  next,
  previous,
  ...props
}: MatchNeighboursProps) => (
  <Card {...props} as="div" className={classNames('hf-match-neighbours', className)} surface="transparent">
    <nav aria-label={label}>
      <ul className="hf-match-neighbours-list">
        <Side match={previous} side="previous" />
        <Side match={next} side="next" />
      </ul>
    </nav>
  </Card>
)
