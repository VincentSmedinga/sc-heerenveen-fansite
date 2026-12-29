import type { ComponentPropsWithoutRef, ReactNode } from 'react'

import { classNames } from '../classNames'
import { Dot } from '../dot-line/DotLine'
import { List } from '../list/List'
import { ShortMatch, type ShortMatchProps } from '../short-match/ShortMatch'

/** One match with its grade. */
export type GradedMatch = {
  /** The quiet line under the match, such as `10 apr 2004`. */
  detail: ReactNode
  /** The grade as it is shown, such as `8,9`. */
  grade: string
  key: string
  /**
   * What ends the quiet line under the match, after a dot, such as `Winner.Word`.
   */
  mark?: ReactNode
  /** The match as the props of `ShortMatch`. */
  match: ShortMatchProps
}

export type GradeListProps = Omit<ComponentPropsWithoutRef<'ul'>, 'children'> & {
  items: readonly GradedMatch[]
}

/**
 * The matches with a grade of one player, for a page on which the grade is the subject.
 * Each one has the grade in front in large figures, in a column of its own, next to it the
 * match as a `ShortMatch` and under that a quiet line. They stand one under the other on a
 * phone and side by side where there is room. A screen reader hears "Cijfer" before the
 * grade, then the match and the line. grade-list.css sets the look.
 */
export const GradeList = ({ className, items, ...props }: GradeListProps) => (
  <List {...props} across className={classNames('hf-grade-list', className)} plain role="list">
    {items.map(({ detail, grade, key, mark, match }) => (
      <List.Item className="hf-grade-list-item" key={key}>
        <span className="hf-grade-list-grade">
          <span className="hf-visually-hidden">Cijfer </span>
          {grade}
        </span>
        <span>
          <ShortMatch {...match} />
          <span className="hf-meta hf-grade-list-detail">
            {detail}
            {mark === undefined || mark === null ? null : (
              <>
                <Dot />
                {mark}
              </>
            )}
          </span>
        </span>
      </List.Item>
    ))}
  </List>
)
