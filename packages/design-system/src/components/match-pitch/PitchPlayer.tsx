import type { ComponentPropsWithoutRef } from 'react'

import { classNames } from '../classNames'
import { MatchIcon, type MatchIconName } from '../match-icon/MatchIcon'
import { type MatchPlayerName } from '../match-timeline/MatchTimeline'
import { PlayerDisc } from './PlayerDisc'

/** The heaviest card the player got in the match. */
export type PitchPlayerCard = {
  kind: 'red-card' | 'yellow-card' | 'yellow-red-card'
  /** Empty when nobody knows the minute: the sentence then has the card and no minute. */
  minute: null | number
  stoppageMinutes?: number | undefined
}

/** What the pitch needs to know of a player in the line-up. */
export type PitchPlayerData = {
  /** Whether he is the captain: a mark and the word in the sentence. */
  captain?: boolean | undefined
  card?: PitchPlayerCard | undefined
  /** His goals, in the order of the clock. A player without any leaves it out. */
  goals?: readonly PitchPlayerGoal[] | undefined
  /**
   * What stands before the name under the disc, to tell him from a namesake: `J.`, or his
   * given name. It needs a surname or a `shortName`; leave it out for a player whose name
   * there is enough. The sentence for a screen reader always has the whole name.
   */
  lead?: string | undefined
  /** The minute he came on. A player of the line-up leaves it out (0). */
  minutesFrom?: number | undefined
  /** The minutes he played, also when he was sent off. The ring shows them. */
  minutesPlayed: number
  name: MatchPlayerName
  /** His shirt number, or empty for a player without one (the old line-ups have none). */
  shirtNumber: null | number
  /**
   * What stands under the disc instead of the surname, for a player whose `name` has no
   * surname of its own, such as an opponent known by one string. The sentence for a screen
   * reader and the list of a team that is not on the pitch keep `name`.
   */
  shortName?: string | undefined
  /** The minute he was substituted. Leave it out for a player who stayed on or was sent off. */
  substitutedOffAt?: number | undefined
}

/** A goal of the player. `ownGoal` is a goal against his own team. */
export type PitchPlayerGoal = {
  /** Empty when nobody knows the minute: the sentence then has the goal and no minute. */
  minute: null | number
  ownGoal?: boolean | undefined
  /** The minutes of added time after `minute`, as the 2 of 90+2. */
  stoppageMinutes?: number | undefined
}

export type PitchPlayerProps = Omit<ComponentPropsWithoutRef<'li'>, 'children'> &
  PitchPlayerData & {
    /**
     * The colour of the opponent's club as `#rrggbb`: his disc is filled with it. It does
     * nothing for a player of sc Heerenveen.
     */
    colour?: string | undefined
    /** Whether the match went into extra time: the ring then runs to 120 minutes, not 90. */
    extraTime?: boolean | undefined
    /** Whether he plays for sc Heerenveen: the disc is filled in our blue for them. */
    ours: boolean
  }

/** A minute as the page writes it: `12’` or, in added time, `90+2’`. Empty for no minute. */
export const pitchMinute = (minute: null | number, stoppageMinutes?: number | undefined) =>
  minute === null
    ? ''
    : stoppageMinutes === undefined || stoppageMinutes === 0
      ? `${minute}’`
      : `${minute}+${stoppageMinutes}’`

/** A word and its minute for the sentence, such as `doelpunt 12’`, or the word alone. */
const withMinute = (word: string, minute: null | number, stoppageMinutes?: number | undefined) =>
  minute === null ? word : `${word} ${pitchMinute(minute, stoppageMinutes)}`

const cardWords: Record<PitchPlayerCard['kind'], string> = {
  'red-card': 'rode kaart',
  'yellow-card': 'gele kaart',
  'yellow-red-card': 'geel-rode kaart',
}

const cardIcons: Record<PitchPlayerCard['kind'], MatchIconName> = {
  'red-card': 'redCard',
  'yellow-card': 'yellowCard',
  'yellow-red-card': 'yellowRedCard',
}

/** The whole name of a player, as a sentence for a screen reader says it. */
export const pitchFullName = (name: MatchPlayerName) =>
  [name.givenName, name.surname].filter((part) => part !== undefined && part !== '').join(' ')

/**
 * What stands under a disc: the `shortName` or the surname, with the lead of a namesake before
 * it, and the given name for a player without either.
 */
export const pitchShownName = (name: MatchPlayerName, lead: string | undefined, shortName: string | undefined) => {
  const surname = shortName ?? (name.surname === '' ? undefined : name.surname)

  return surname === undefined
    ? (name.givenName ?? '')
    : lead === undefined || lead === ''
      ? surname
      : `${lead} ${surname}`
}

/**
 * The sentence a screen reader hears for a player, such as "Bram Visser, rugnummer 1,
 * aanvoerder, doelpunt 12', gele kaart 27', eruit 62', 90 minuten". Every mark on the pitch has
 * a word in it, so no mark is the only sign. A player without a shirt number has his name and
 * no word about the number.
 */
export function pitchPlayerSentence(player: PitchPlayerData): string {
  const parts = [pitchFullName(player.name)]

  if (player.shirtNumber !== null) {
    parts.push(`rugnummer ${player.shirtNumber}`)
  }

  if (player.captain === true) {
    parts.push('aanvoerder')
  }

  for (const goal of player.goals ?? []) {
    parts.push(withMinute(goal.ownGoal === true ? 'eigen doelpunt' : 'doelpunt', goal.minute, goal.stoppageMinutes))
  }

  if (player.card !== undefined) {
    parts.push(withMinute(cardWords[player.card.kind], player.card.minute, player.card.stoppageMinutes))
  }

  if (player.substitutedOffAt !== undefined) {
    parts.push(`eruit ${pitchMinute(player.substitutedOffAt)}`)
  }

  parts.push(`${player.minutesPlayed} ${player.minutesPlayed === 1 ? 'minuut' : 'minuten'}`)

  return parts.join(', ')
}

/**
 * The arc of the ring in degrees: where it starts (the minute he came on) and how far it runs
 * (the minutes he played). A full match is 360 degrees, whether it lasted 90 or 120 minutes.
 */
export function pitchRingArc(player: PitchPlayerData, extraTime: boolean) {
  const length = extraTime ? 120 : 90
  const from = Math.min(Math.max(player.minutesFrom ?? 0, 0), length)
  const played = Math.min(Math.max(player.minutesPlayed, 0), length - from)

  return { length: (played / length) * 360, start: (from / length) * 360 }
}

/** The kind of the mark for his goals: red only when every goal was against his own team. */
const goalKind = (goals: readonly PitchPlayerGoal[]): MatchIconName =>
  goals.every((goal) => goal.ownGoal === true) ? 'ownGoal' : 'goal'

/**
 * A player on the pitch: a round disc with the shirt number, a ring round it that shows the
 * minutes he played (an arc that starts at the minute he came on, with a gap between disc and
 * ring), marks for a goal (top right, red when every goal was an own goal), the heaviest card
 * (top left), being substituted (bottom right) and the captain (an "A", bottom left), and his
 * surname in small letters under it. A long surname runs over as many lines as it needs, with
 * hyphens, and is never cut off. It is a list item with one sentence for a screen reader
 * (`pitchPlayerSentence`); everything drawn is hidden from it. The pitch (`MatchPitch`) puts
 * it in place; on its own it is a column of disc and name. pitch-player.css gives it its look.
 */
export const PitchPlayer = ({
  captain,
  card,
  className,
  colour,
  extraTime = false,
  goals,
  lead,
  minutesFrom,
  minutesPlayed,
  name,
  ours,
  shirtNumber,
  shortName,
  style,
  substitutedOffAt,
  ...props
}: PitchPlayerProps) => {
  const player: PitchPlayerData = {
    captain,
    card,
    goals,
    minutesFrom,
    minutesPlayed,
    name,
    shirtNumber,
    substitutedOffAt,
  }
  const arc = pitchRingArc(player, extraTime)
  const shownName = pitchShownName(name, lead, shortName)

  return (
    <li
      {...props}
      className={classNames('hf-pitch-player', ours ? 'hf-pitch-player-ours' : 'hf-pitch-player-theirs', className)}
      style={style}
    >
      <span className="hf-visually-hidden">{pitchPlayerSentence(player)}</span>
      <span aria-hidden="true" className="hf-pitch-player-drawing">
        <PlayerDisc arc={arc} colour={colour} ours={ours} shirtNumber={shirtNumber}>
          {goals !== undefined && goals.length > 0 ? (
            <span className="hf-pitch-player-mark hf-pitch-player-mark-goal">
              <MatchIcon name={goalKind(goals)} />
            </span>
          ) : null}
          {card === undefined ? null : (
            <span className="hf-pitch-player-mark hf-pitch-player-mark-card">
              <MatchIcon name={cardIcons[card.kind]} />
            </span>
          )}
          {substitutedOffAt === undefined ? null : (
            <span className="hf-pitch-player-mark hf-pitch-player-mark-out">
              <MatchIcon name="out" />
            </span>
          )}
          {captain === true ? <span className="hf-pitch-player-mark hf-pitch-player-mark-captain">A</span> : null}
        </PlayerDisc>
        <span className="hf-pitch-player-name">
          <span className="hf-pitch-player-surname">{shownName}</span>
          {substitutedOffAt === undefined ? null : (
            <span className="hf-pitch-player-off">eruit {pitchMinute(substitutedOffAt)}</span>
          )}
        </span>
      </span>
    </li>
  )
}
