import { type ComponentPropsWithoutRef, type ReactNode, useId } from 'react'

import type { Outcome } from '../outcome'

import { classNames } from '../classNames'
import { Heading } from '../heading/Heading'
import { List } from '../list/List'

export type OnThisDayMatch = {
  /** The clubs in the order they were announced, such as `FC Testdorp – sc Heerenveen`. */
  clubs: string
  /**
   * How the match went for sc Heerenveen, which colours the score: after a shoot-out the winner
   * of the shoot-out.
   */
  outcome: Outcome
  /** The result as written, such as `1–3`. */
  score: string
  /**
   * The score of the shoot-out that decided the match, in the order of the clubs, as `score`
   * has it. The card writes it after the result as `(4–2 n.s.)`, and a screen reader hears the
   * full words, so the colour is never the only sign of who won.
   */
  shootOut?: undefined | { first: number; second: number }
  /** The year, such as `2023`. */
  year: string
}

export type OnThisDayProps = Omit<ComponentPropsWithoutRef<'section'>, 'children' | 'title'> & {
  /** The `CardLink` under the matches, such as `Alle 112 wedstrijden in november`. */
  children?: ReactNode
  /**
   * The sentences under the heading: how many matches there are, where they were played and how
   * they went.
   */
  intro: string
  /** The level of the heading: 2 on its own, 3 in a group of cards. */
  level?: 2 | 3
  /** The matches, the newest first. */
  matches: readonly OnThisDayMatch[]
  /** The heading, such as `Op deze dag: 11 november`. */
  title: string
}

/** The score of a shoot-out under the result: short for the eye, in full when read out. */
const ShootOut = ({ first, second }: { first: number; second: number }) => (
  <>
    <span aria-hidden="true" className="hf-on-this-day-shoot-out">
      ({first}–{second} <abbr title="Na strafschoppen">n.s.</abbr>)
    </span>
    <span className="hf-visually-hidden">{`, na strafschoppen ${first} tegen ${second}`}</span>
  </>
)

/**
 * The matches that were played on the date of today in earlier years, in a warm card: the
 * year, the clubs and the result of each, in the colour of its outcome, and a link to more.
 * The colour is not the only sign: the clubs and the score say the same, with the score of a
 * shoot-out where one decided, and the intro counts the outcomes. Leave the card out on a day
 * without matches.
 */
export const OnThisDay = ({ children, className, intro, level = 2, matches, title, ...props }: OnThisDayProps) => {
  const headingId = useId()

  return (
    <section
      aria-labelledby={headingId}
      className={classNames('hf-card hf-card-warm hf-on-this-day', className)}
      {...props}
    >
      <Heading id={headingId} level={level}>
        {title}
      </Heading>
      <p className="hf-meta hf-on-this-day-intro">{intro}</p>
      <List className="hf-on-this-day-list" plain role="list">
        {matches.map((match) => (
          <List.Item className="hf-on-this-day-match" key={`${match.year}|${match.clubs}`}>
            <span className="hf-on-this-day-year">{match.year}</span>
            <span className="hf-on-this-day-clubs">{match.clubs}</span>
            <span className={`hf-on-this-day-score hf-on-this-day-score-${match.outcome}`}>
              {match.score}
              {match.shootOut && <ShootOut {...match.shootOut} />}
            </span>
          </List.Item>
        ))}
      </List>
      {children}
    </section>
  )
}
