import { MatchIcon, Text } from '@fansite/design-system'

import type { ListedGoal } from './player-goal-list'

import { MetaLine } from './MetaLine'

/**
 * The line under a match on the page of his goals: the ball and the minute for each goal, in
 * the order of the clock, with "strafschop" after a penalty. A screen reader hears the icon as
 * "Doelpunt" and the minute as a minute.
 */
export function PlayerGoalLine({ goals }: { goals: readonly ListedGoal[] }) {
  return (
    <MetaLine
      parts={goals.map((goal, index) => (
        <Goal goal={goal} key={index} />
      ))}
    />
  )
}

function Goal({ goal: { minute, penalty, stoppage } }: { goal: ListedGoal }) {
  const added = stoppage === undefined || stoppage === 0 ? '' : `+${stoppage}`

  return (
    <Text as="span" style={{ whiteSpace: 'nowrap' }}>
      <MatchIcon label="Doelpunt" name="goal" />{' '}
      {minute === undefined ? (
        'minuut onbekend'
      ) : (
        <>
          <Text aria-hidden="true" as="span">{`${minute}${added}’`}</Text>
          <Text as="span" className="hf-visually-hidden">
            {`minuut ${minute}${added === '' ? '' : ` plus ${stoppage}`}`}
          </Text>
        </>
      )}
      {penalty ? ' strafschop' : null}
    </Text>
  )
}
