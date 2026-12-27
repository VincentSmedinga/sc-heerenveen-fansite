import { Fragment } from 'react'

import { Dot } from '../dot-line/DotLine'
import { MatchIcon } from '../match-icon/MatchIcon'
import { cardIcons, cardWords, pitchMinute, type PitchPlayerCard, type PitchPlayerGoal } from './PitchPlayer'

type Marks = {
  /** All his cards, in the order of the clock. */
  cards: readonly PitchPlayerCard[]
  /** His goals, in the order of the clock. */
  goals: readonly PitchPlayerGoal[]
}

/** A word with its minute as a sentence says it, such as "gele kaart in minuut 90+2". */
const inMinute = (word: string, minute: null | number, stoppageMinutes?: number | undefined) =>
  minute === null
    ? word
    : `${word} in minuut ${minute}${stoppageMinutes === undefined || stoppageMinutes === 0 ? '' : `+${stoppageMinutes}`}`

/**
 * The words a screen reader hears for the marks behind a name: each goal, then each card, such
 * as "doelpunt in minuut 18", "strafschop in minuut 54", "eigen doelpunt" and "gele kaart in
 * minuut 27".
 */
export const markWords = ({ cards, goals }: Marks) => [
  ...goals.map((goal) =>
    inMinute(
      goal.ownGoal === true ? 'eigen doelpunt' : goal.penalty === true ? 'strafschop' : 'doelpunt',
      goal.minute,
      goal.stoppageMinutes,
    ),
  ),
  ...cards.map((card) => inMinute(cardWords[card.kind], card.minute, card.stoppageMinutes)),
]

/**
 * The marks behind a name in a list of players: first each goal, then each card, each after a
 * dot as its icon and its minute, and "str." for a goal from the penalty spot. A card has no
 * word: the fills of a yellow and a red card differ enough in brightness (see `MatchIcon`).
 * Each mark stays on one line, and the line can break between two. It is drawing only: the
 * list hides it from a screen reader and says `markWords`.
 */
export const PlayerMarks = ({ cards, goals }: Marks) => (
  <>
    {goals.map((goal, index) => (
      <Fragment key={`goal-${index}`}>
        <Dot className="hf-meta" />
        <span className="hf-meta hf-match-mark">
          <MatchIcon name={goal.ownGoal === true ? 'ownGoal' : 'goal'} />{' '}
          {pitchMinute(goal.minute, goal.stoppageMinutes)}
          {goal.penalty === true ? (goal.minute === null ? 'str.' : ' str.') : null}
        </span>
      </Fragment>
    ))}
    {cards.map((card, index) => (
      <Fragment key={`card-${index}`}>
        <Dot className="hf-meta" />
        <span className="hf-meta hf-match-mark">
          <MatchIcon name={cardIcons[card.kind]} /> {pitchMinute(card.minute, card.stoppageMinutes)}
        </span>
      </Fragment>
    ))}
  </>
)
