import type { ComponentPropsWithoutRef } from 'react'

import { Card } from '../card/Card'
import { classNames } from '../classNames'
import { Link } from '../link/Link'

/** The season before or after the one of the page. */
export type SeasonNeighbour = {
  /** The address of the page of that season. */
  href: string
  /** The season as a visitor reads it, such as `2004/05`. */
  season: string
  /** How far we got, such as `Achtste finale`. Leave it out when it is not known. */
  stage?: string | undefined
}

export type SeasonNeighboursProps = Omit<ComponentPropsWithoutRef<'div'>, 'children'> & {
  /** The address of the page with all seasons. */
  allHref: string
  /** The label of the navigation for a screen reader. */
  label?: string
  /** The season after this one. Leave it out for the last season. */
  next?: SeasonNeighbour | undefined
  /** The season before this one. Leave it out for the first season. */
  previous?: SeasonNeighbour | undefined
}

/**
 * One side of the card: the arrow in front for the previous season and behind for the next one.
 * The words "Vorig seizoen: " and "Volgend seizoen: " are only for a screen reader.
 */
function Side({ season, side }: { season: SeasonNeighbour | undefined; side: 'next' | 'previous' }) {
  if (season === undefined) {
    return null
  }

  return (
    <li className="hf-season-neighbours-item" data-side={side}>
      <Link href={season.href} icon={side === 'next' ? 'arrow-right' : 'arrow-left'}>
        <span className="hf-visually-hidden">{side === 'next' ? 'Volgend seizoen: ' : 'Vorig seizoen: '}</span>
        {/* The space before the dot does not break, so the dot never starts a line. */}
        {season.stage === undefined ? season.season : `${season.season}\u00a0· ${season.stage}`}
      </Link>
    </li>
  )
}

/**
 * The links to the season before and after the one of the page, with the way to all seasons
 * between them, at the bottom of the page, in a transparent Card: "2004/05 · Achtste finale"
 * with the arrow in front, "Alle seizoenen" with the arrow up and "2006/07 · Tweede ronde" with
 * the arrow behind. A screen reader hears "Vorig seizoen: " or "Volgend seizoen: " before the
 * season. From 30 rem of room the three stand next to each other: the previous at the left,
 * all seasons in the middle and the next at the right. Below it they stand under each other, in
 * that order.
 */
export const SeasonNeighbours = ({
  allHref,
  className,
  label = 'Vorig en volgend seizoen',
  next,
  previous,
  ...props
}: SeasonNeighboursProps) => (
  <Card {...props} as="div" className={classNames('hf-season-neighbours', className)} surface="transparent">
    <nav aria-label={label}>
      <ul className="hf-season-neighbours-list">
        <Side season={previous} side="previous" />
        <li className="hf-season-neighbours-item" data-side="all">
          <Link href={allHref} icon="arrow-up">
            Alle seizoenen
          </Link>
        </li>
        <Side season={next} side="next" />
      </ul>
    </nav>
  </Card>
)
