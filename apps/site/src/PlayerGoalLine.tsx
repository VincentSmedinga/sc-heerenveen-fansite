import { MatchIcon, type MatchIconName, Text } from '@fansite/design-system'

import type { ListedGoal } from './player-goal-list'

import { MetaLine } from './MetaLine'

/** What stands under a match for one thing he did: its icon, its name and the minute. */
export type PlayerEvent = {
  icon: MatchIconName
  /** What a screen reader calls the icon, such as `Assist`. */
  label: string
  minute: number | undefined
  stoppage: number | undefined
  /** We don't know the goal of an assist: the line has the icon and `label`, no minute. */
  unplaced?: true | undefined
  /** A word after the minute, such as `strafschop`. */
  word?: string | undefined
}

/**
 * The line under a match on a list page of a player: the icon and the minute of each thing he
 * did, in the order of the clock. A screen reader hears the icon by its name and the minute as
 * a minute. Of an `unplaced` thing the name stands in words, so both read it.
 */
export function PlayerEventLine({ events }: { events: readonly PlayerEvent[] }) {
  return (
    <MetaLine
      parts={events.map((event, index) => (
        <Event event={event} key={index} />
      ))}
    />
  )
}

/** The line of his goals: the ball and the minute, with "strafschop" after a penalty. */
export function PlayerGoalLine({ goals }: { goals: readonly ListedGoal[] }) {
  return (
    <PlayerEventLine
      events={goals.map(({ minute, penalty, stoppage }) => ({
        icon: 'goal',
        label: 'Doelpunt',
        minute,
        stoppage,
        word: penalty ? 'strafschop' : undefined,
      }))}
    />
  )
}

function Event({ event: { icon, label, minute, stoppage, unplaced, word } }: { event: PlayerEvent }) {
  if (unplaced) {
    return (
      <Text as="span" style={{ whiteSpace: 'nowrap' }}>
        <MatchIcon name={icon} /> {label}
      </Text>
    )
  }

  const added = stoppage === undefined || stoppage === 0 ? '' : `+${stoppage}`

  // Only the icon and the first word after it stay together: the rest may wrap, so a long line
  // fits a narrow screen with large text.
  return (
    <Text as="span">
      <Text as="span" style={{ whiteSpace: 'nowrap' }}>
        <MatchIcon label={label} name={icon} />{' '}
        {minute === undefined ? (
          'minuut'
        ) : (
          <>
            <Text aria-hidden="true" as="span">{`${minute}${added}’`}</Text>
            <Text as="span" className="hf-visually-hidden">
              {`minuut ${minute}${added === '' ? '' : ` plus ${stoppage}`}`}
            </Text>
          </>
        )}
      </Text>
      {minute === undefined ? ' onbekend' : null}
      {word === undefined ? null : ` ${word}`}
    </Text>
  )
}
