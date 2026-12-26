import { type ComponentPropsWithoutRef, type ReactNode, useId } from 'react'

import { classNames } from '../classNames'
import { Heading } from '../heading/Heading'
import { List } from '../list/List'
import { ShortMatch, type ShortMatchProps } from '../short-match/ShortMatch'

export type OnThisDayMatch = {
  /** What tells the match from the others: the key of the line. */
  id: number | string
  /** The match as a `ShortMatch`: with `href` to its page, the line is a link. */
  match: ShortMatchProps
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

/**
 * The matches that were played on the date of today in earlier years, in a soft card: the year
 * and the match of each, as a `ShortMatch`, and a link to more. The intro counts the outcomes.
 * Leave the card out on a day without matches.
 */
export const OnThisDay = ({ children, className, intro, level = 2, matches, title, ...props }: OnThisDayProps) => {
  const headingId = useId()

  return (
    <section
      aria-labelledby={headingId}
      className={classNames('hf-card hf-card-soft hf-on-this-day', className)}
      {...props}
    >
      <Heading id={headingId} level={level}>
        {title}
      </Heading>
      <p className="hf-meta hf-on-this-day-intro">{intro}</p>
      <List className="hf-on-this-day-list" plain role="list">
        {matches.map(({ id, match, year }) => (
          <List.Item className="hf-on-this-day-match" key={id}>
            <span className="hf-on-this-day-year">{year}</span>
            <ShortMatch {...match} />
          </List.Item>
        ))}
      </List>
      {children}
    </section>
  )
}
