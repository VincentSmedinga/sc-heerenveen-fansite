import { type ComponentPropsWithoutRef, Fragment, type ReactNode } from 'react'

import { classNames } from '../classNames'
import { type Outcome, outcomeOf } from '../outcome'
import { shownMinute, spokenMinute } from './minute'

/** What we know of a goal: each part only when we know it. */
export type ShortGoalFacts = {
  /** The minute on the clock: 45 for "45+2". Left out when we don't know it. */
  minute?: number | undefined
  /** Whether it was a penalty: "str." follows the goal. Say under the list what that is. */
  penalty?: boolean | undefined
  /**
   * The goals of the home club and of the other one after this goal. Leave it out when it is
   * not certain.
   */
  score?: undefined | { away: number; home: number }
  /** The minutes of added time after `minute`: 2 for "45+2". Leave it out in regular time. */
  stoppageMinutes?: number | undefined
}

export type ShortGoalProps = Omit<ComponentPropsWithoutRef<'span'>, 'children'> &
  ShortGoalFacts & {
    /** A short goal has no children: everything it shows comes from the props below. */
    children?: never
    /** Whether sc Heerenveen played at home: it says which side of the score is theirs. */
    home: boolean
    /**
     * What stands before the goal, such as its icon (`MatchIcon`): it stays on one line with
     * the first of the minute, the score and "str.". A screen reader doesn't get it, so say
     * the word beside the goal where it has to be heard.
     */
    lead?: ReactNode
  }

/** What a screen reader hears about the score after a goal, from sc Heerenveen's side. */
const leadWords: Record<Outcome, string> = { draw: 'gelijk', loss: 'achter', win: 'voor' }

/**
 * Whether there is anything to say about a goal on its own. A list leaves a goal without
 * anything out of its line, and says how many goals there were when it has to.
 */
export const hasShortGoal = ({ minute, penalty = false, score }: ShortGoalFacts) =>
  minute !== undefined || score !== undefined || penalty

/**
 * One goal in one short part of a line, such as `78’ 2–1 str.`: the minute with its added time,
 * the score after the goal and "str." for a penalty, each only when known. It is the form of a
 * goal for every list of matches with goals. The score is in the order of the clubs, the home
 * club first, as the result above it is, also for a goal of the opponent. It is plain text: not
 * bold and without a colour, which the result of the match has. A screen reader hears the goal
 * in words instead: "Minuut 78, stand 2 tegen 1, voor", with "gelijk" or "achter" for how sc
 * Heerenveen stands. It doesn't break over two lines, unless a list lets it: then only
 * between the minute, the score and "str.". Without anything to say it shows nothing.
 * short-goal.css gives it its look.
 */
export const ShortGoal = ({
  className,
  home,
  lead,
  minute,
  penalty = false,
  score,
  stoppageMinutes = 0,
  ...props
}: ShortGoalProps) => {
  if (!hasShortGoal({ minute, penalty, score })) {
    return null
  }

  const outcome = score && outcomeOf(home ? score.home : score.away, home ? score.away : score.home)
  const spoken = [
    minute === undefined ? undefined : spokenMinute(minute, stoppageMinutes),
    score && outcome && `stand ${score.home} tegen ${score.away}, ${leadWords[outcome]}`,
    penalty ? 'strafschop' : undefined,
  ]
    .filter((words) => words !== undefined)
    .join(', ')
  const pieces: ReactNode[] = [
    ...(minute === undefined ? [] : [shownMinute(minute, stoppageMinutes)]),
    ...(score === undefined ? [] : [`${score.home}–${score.away}`]),
    ...(penalty ? [<abbr title="Strafschop">str.</abbr>] : []),
  ]

  return (
    <span {...props} className={classNames('hf-short-goal', className)}>
      <span aria-hidden="true">
        {pieces.map((piece, index) => (
          // The pieces have no names, so the position is the only key.
          <Fragment key={index}>
            {index > 0 ? ' ' : null}
            {lead === undefined ? (
              piece
            ) : (
              // Only with something before it may a list let the goal break between pieces.
              <span className="hf-short-goal-piece">
                {index === 0 ? <>{lead} </> : null}
                {piece}
              </span>
            )}
          </Fragment>
        ))}
      </span>
      <span className="hf-visually-hidden">{spoken.charAt(0).toUpperCase() + spoken.slice(1)}</span>
    </span>
  )
}
