import type { ComponentPropsWithoutRef } from 'react'

import { classNames } from '../classNames'
import { Heading, type HeadingLevel } from '../heading/Heading'
import { MatchIcon, type MatchIconName } from '../match-icon/MatchIcon'
import { PlayerName } from '../player-name/PlayerName'
import { halfOf, type MatchHalf, matchHalves } from './halves'

/** A name as `PlayerName` shows it: the given name, and the surname in the stronger weight. */
export type MatchPlayerName = {
  /** The given name. Leave it out for a player known by one name. */
  givenName?: string | undefined
  /**
   * The page of the player when he has one: the name is then a link. A player of the opponent,
   * or a name without a person, has none and stays plain text.
   */
  href?: string | undefined
  /** The surname. Empty for a name that cannot be split: it is then in `givenName`. */
  surname: string
}

/** The moment of an event and the team it belongs to, which every event has. */
type MatchEventBase = {
  /**
   * Draws a frame around the line, such as for the event of the row an editor just changed in
   * the preview of a form. The frame is a line round the event, so it shows without colour.
   */
  highlighted?: boolean | undefined
  /**
   * The minute on the clock: 45 for "45+2". Empty when nobody knows it, such as for a goal or
   * a yellow card of the old fansite: the event then stands in a block of its own, last,
   * without a minute.
   */
  minute: null | number
  /** Whether the event is of sc Heerenveen. Otherwise it is of the opponent. */
  ours: boolean
  /** The minutes of added time after `minute`: 2 for "45+2". Leave it out in regular time. */
  stoppageMinutes?: null | number | undefined
  /** The name of the team, written out, such as `sc Heerenveen` or `Testdorp FC`. */
  team: string
}

/** The kinds of event that only name one player. */
export const matchPlayerEventKinds = [
  'yellow-card',
  'yellow-red-card',
  'red-card',
  'penalty-missed',
  'penalty-saved',
] as const

export type MatchPlayerEventKind = (typeof matchPlayerEventKinds)[number]

export type MatchTimelineEvent =
  | (MatchEventBase & {
      /** The player who gave the assist. Not for a penalty or an own goal. */
      assist?: MatchPlayerName | undefined
      kind: 'goal'
      /**
       * Whether it is an own goal. The team and `ours` are the one of the player who scored it,
       * so the line says whose player made it.
       */
      ownGoal?: boolean | undefined
      /** Whether it was scored from the penalty spot. */
      penalty?: boolean | undefined
      /** The player who scored. */
      player: MatchPlayerName
      /**
       * The score after this goal. Leave it out when it is not certain, such as for a match
       * whose goals do not add up to the result: the line is then as it was.
       */
      score?: MatchTimelineScore | undefined
    })
  | (MatchEventBase & {
      kind: 'substitution'
      /** The player who comes on. */
      playerIn: MatchPlayerName
      /** The player who goes off. */
      playerOut: MatchPlayerName
    })
  | (MatchEventBase & { kind: MatchPlayerEventKind; player: MatchPlayerName })

export type MatchTimelineProps = Omit<ComponentPropsWithoutRef<'div'>, 'children'> & {
  /**
   * The events in the order of the clock, goals, substitutions, cards and missed penalties
   * together. The component puts them in the block they belong to.
   */
  events: MatchTimelineEvent[]
  /**
   * Whether the match went into extra time. The events after minute 90 then stand in a third
   * block, "Verlenging". Without it they stay in the second half.
   */
  extraTime?: boolean | undefined
  /**
   * The level of the headings of the blocks in the structure of the page. The default is 3,
   * for a page where the course of the match has a heading of level 2.
   */
  headingLevel?: Exclude<HeadingLevel, 1> | undefined
}

/**
 * The score of the match at the moment of a goal, with the goal in it: the goals of both clubs
 * and their names, so the line can write it in the order of the header (the home club first)
 * and say whose goals they are. `ourSide` is the side of sc Heerenveen, which decides the
 * colour: green when we lead, grey when level and red when we trail.
 */
export type MatchTimelineScore = {
  away: number
  awayName: string
  home: number
  homeName: string
  ourSide: 'away' | 'home'
}

/**
 * What an event is called for a screen reader, which hears it before the name of the player.
 * The eye gets the icon instead, and a word beside an icon that says the same would be said
 * twice. A missed or a stopped penalty has the same icon, so those two keep their word.
 */
const kindNames: Record<Exclude<MatchTimelineEvent['kind'], 'goal'>, string> = {
  'penalty-missed': 'Gemiste strafschop',
  'penalty-saved': 'Gestopte strafschop',
  'red-card': 'Rode kaart',
  substitution: 'Wissel',
  'yellow-card': 'Gele kaart',
  'yellow-red-card': 'Geel-rode kaart',
}

const blockNames: Record<MatchHalf, string> = {
  'extra-time': 'Verlenging',
  first: 'Eerste helft',
  second: 'Tweede helft',
  unknown: 'Minuut onbekend',
}

const Name = ({ name }: { name: MatchPlayerName }) => (
  <PlayerName givenName={name.givenName} href={name.href} surname={name.surname} />
)

/** The icon of each kind of event. A goal has two: its own for one against its own team. */
const kindIcons: Record<Exclude<MatchTimelineEvent['kind'], 'goal'>, MatchIconName> = {
  'penalty-missed': 'penaltyMissed',
  'penalty-saved': 'penaltyMissed',
  'red-card': 'redCard',
  substitution: 'substitution',
  'yellow-card': 'yellowCard',
  'yellow-red-card': 'yellowRedCard',
}

function iconName(event: MatchTimelineEvent): MatchIconName {
  if (event.kind === 'goal') {
    return event.ownGoal ? 'ownGoal' : 'goal'
  }

  return kindIcons[event.kind]
}

function kindName(event: MatchTimelineEvent) {
  if (event.kind !== 'goal') {
    return kindNames[event.kind]
  }

  return event.ownGoal ? 'Eigen doelpunt' : event.penalty ? 'Doelpunt (strafschop)' : 'Doelpunt'
}

/** Whether we lead, the match is level or we trail after the goal: the tone of the score. */
function toneOf({ away, home, ourSide }: MatchTimelineScore): 'draw' | 'loss' | 'win' {
  const ours = ourSide === 'home' ? home : away
  const theirs = ourSide === 'home' ? away : home

  return ours > theirs ? 'win' : ours < theirs ? 'loss' : 'draw'
}

const hasWord = (event: MatchTimelineEvent) => event.kind === 'penalty-missed' || event.kind === 'penalty-saved'

const hasAddedTime = (event: MatchTimelineEvent) =>
  event.stoppageMinutes !== null && event.stoppageMinutes !== undefined

/** What a screen reader hears of the score: the clubs with their goals, as the eye reads it. */
const spokenScore = ({ away, awayName, home, homeName }: MatchTimelineScore) =>
  `, stand ${homeName} ${home}, ${awayName} ${away}`

/** What a screen reader hears first: the team, the minute, the kind of event and the score. */
const spoken = (event: MatchTimelineEvent) => {
  const score = event.kind === 'goal' && event.score !== undefined ? spokenScore(event.score) : ''

  if (event.minute === null) {
    return `${event.team}: ${kindName(event)}${score}: `
  }

  const added = hasAddedTime(event) ? ` plus ${event.stoppageMinutes}` : ''

  return `${event.team}: Minuut ${event.minute}${added}, ${kindName(event)}${score}: `
}

function Event({ event }: { event: MatchTimelineEvent }) {
  return (
    // Two events can share a minute and a player, so the place in the list is the key.
    <li className={classNames('hf-match-event', event.highlighted === true && 'hf-match-event-highlighted')}>
      <span
        aria-hidden="true"
        className={classNames('hf-match-event-minute', event.ours && 'hf-match-event-minute-ours')}
      >
        {event.minute === null ? '–' : `${event.minute}${hasAddedTime(event) ? `+${event.stoppageMinutes}` : ''}’`}
      </span>
      <span className="hf-match-event-text">
        <span className="hf-visually-hidden">{spoken(event)}</span>
        <span className="hf-match-event-line">
          <MatchIcon name={iconName(event)} />
          {event.kind === 'goal' && event.score !== undefined ? (
            <>
              <span
                aria-hidden="true"
                className={classNames('hf-match-event-score', `hf-match-event-score-${toneOf(event.score)}`)}
              >
                {event.score.home}–{event.score.away}
              </span>{' '}
            </>
          ) : null}
          {hasWord(event) ? (
            <>
              <span aria-hidden="true" className="hf-match-event-kind">
                {kindName(event)}
              </span>{' '}
            </>
          ) : null}
          {event.kind === 'substitution' ? <Name name={event.playerIn} /> : <Name name={event.player} />}
          {event.kind === 'goal' && (event.ownGoal === true || event.penalty === true) ? (
            <span aria-hidden="true" className="hf-match-event-note">
              {' '}
              ({event.ownGoal === true ? 'eigen doelpunt' : 'strafschop'})
            </span>
          ) : null}
        </span>
        {event.kind === 'substitution' ? (
          <span className="hf-match-event-assist">
            voor <Name name={event.playerOut} />
          </span>
        ) : null}
        {event.kind === 'goal' && event.assist !== undefined ? (
          <span className="hf-match-event-assist">
            assist <Name name={event.assist} />
          </span>
        ) : null}
      </span>
    </li>
  )
}

/**
 * The course of a played match in blocks: the two halves, after extra time a third block,
 * Verlenging, and the events without a minute in a last block, Minuut onbekend, with a dash for
 * the minute that a screen reader skips, and the team and kind of event only. In a block every
 * event is one line: the minute as a plain number, written 45+2’, bold for sc Heerenveen and
 * regular for the opponent, then the icon and the name of the player. A goal from a penalty or
 * an own goal says so after the name, a substitution names the player who comes on, and "voor"
 * and the player who goes off are on a line of their own, like an assist, in small letters. A
 * word beside an icon that says the same is left out for the eye. A screen reader hears the
 * team, the minute and the kind of event first: "sc Heerenveen: Minuut 45 plus 2, Doelpunt
 * (strafschop): ...". Each block is a numbered list with a name, under a heading of the level
 * given. From a container of 40 rem the two halves flow through two columns of about the same
 * height, so the second half often starts low on the left and goes on at the right. Extra time
 * and Minuut onbekend stand under both columns. A column does not end on a heading and an event
 * is not split. match-timeline.css gives it its look.
 */
export const MatchTimeline = ({
  className,
  events,
  extraTime = false,
  headingLevel = 3,
  ...props
}: MatchTimelineProps) => {
  const block = (half: MatchHalf) => {
    const inBlock = events.filter((event) => halfOf(event.minute, extraTime) === half)

    return (
      <div className="hf-match-timeline-block" key={half}>
        <Heading level={headingLevel}>{blockNames[half]}</Heading>
        {inBlock.length === 0 ? (
          <p className="hf-match-timeline-empty">Niets wat we bijhouden.</p>
        ) : (
          <ol aria-label={blockNames[half]} className="hf-match-timeline-list" role="list">
            {inBlock.map((event, index) => (
              <Event event={event} key={index} />
            ))}
          </ol>
        )}
      </div>
    )
  }
  const after = matchHalves.filter(
    (half) =>
      (half === 'extra-time' && extraTime) || (half === 'unknown' && events.some((event) => event.minute === null)),
  )

  return (
    <div {...props} className={classNames('hf-match-timeline', className)} role="group">
      <div className="hf-match-timeline-blocks">
        <div className="hf-match-timeline-halves">
          {block('first')}
          {block('second')}
        </div>
        {after.map(block)}
      </div>
    </div>
  )
}
