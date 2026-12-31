import type { ComponentPropsWithoutRef, ReactNode } from 'react'

import { classNames } from '../classNames'
import { MatchIcon, type MatchIconName } from '../match-icon/MatchIcon'
import { type MatchPlayerName } from '../match-timeline/MatchTimeline'
import { WinnerMark } from '../winner/WinnerMark'
import { PitchSurname } from './PitchSurname'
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
  /**
   * All his cards, in the order of the clock, for a list of players: the pitch draws `card`
   * only. Without it a list shows `card`.
   */
  cards?: readonly PitchPlayerCard[] | undefined
  /** His goals, in the order of the clock. A player without any leaves it out. */
  goals?: readonly PitchPlayerGoal[] | undefined
  /**
   * What stands before the name under the disc, to tell him from a namesake: `J.`, or his
   * given name. It needs a surname or a `shortName`; leave it out for a player whose name
   * there is enough. The sentence for a screen reader always has the whole name, or for a link
   * the shown name and the given name.
   */
  lead?: string | undefined
  /**
   * The minute his minutes count from: the one he came on in, or 45 after a substitution at
   * half time. A player of the line-up leaves it out (0).
   */
  minutesFrom?: number | undefined
  /**
   * The minutes he played, also when he was sent off. The ring shows them. `null` when nobody
   * knows them, such as after a substitution without a minute: the ring then has no arc and the
   * sentence says so.
   */
  minutesPlayed: null | number
  name: MatchPlayerName
  /** His shirt number, or empty for a player without one (the old line-ups have none). */
  shirtNumber: null | number
  /**
   * What stands under the disc instead of the surname, for a player whose `name` has no
   * surname of its own, such as an opponent known by one string. The sentence for a screen
   * reader and the list of a team that is not on the pitch keep `name`.
   */
  shortName?: string | undefined
  /**
   * The minute he was substituted, or `null` when nobody knows it. Leave it out for a player
   * who stayed on or was sent off.
   */
  substitutedOffAt?: null | number | undefined
  /**
   * Whether the supporters graded him the Uitblinker of the match: the mark stands after his
   * name and the sentence has the word.
   */
  uitblinker?: boolean | undefined
}

/** A goal of the player. `ownGoal` is a goal against his own team. */
export type PitchPlayerGoal = {
  /** Empty when nobody knows the minute: the sentence then has the goal and no minute. */
  minute: null | number
  ownGoal?: boolean | undefined
  /** Whether it was scored from the penalty spot: a list of players then writes "str.". */
  penalty?: boolean | undefined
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

export const cardWords: Record<PitchPlayerCard['kind'], string> = {
  'red-card': 'rode kaart',
  'yellow-card': 'gele kaart',
  'yellow-red-card': 'geel-rode kaart',
}

export const cardIcons: Record<PitchPlayerCard['kind'], MatchIconName> = {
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
 * His goals by kind, his own goals apart from the others, in the order in which each kind came
 * first.
 */
const goalGroups = (goals: readonly PitchPlayerGoal[]) =>
  [false, true]
    .map((own) => goals.filter((goal) => (goal.ownGoal === true) === own))
    .filter((group) => group.length > 0)
    .sort((first, second) => goals.indexOf(first[0]!) - goals.indexOf(second[0]!))

/** One goal as `doelpunt 12’`, more as `3 doelpunten: 18’, 29’ en 34’`. */
const goalWords = (group: readonly PitchPlayerGoal[]) => {
  const word = group[0]?.ownGoal === true ? 'eigen doelpunt' : 'doelpunt'

  if (group.length === 1) {
    return withMinute(word, group[0]!.minute, group[0]!.stoppageMinutes)
  }

  const count = `${group.length} ${word}en`
  const minutes = group.map((goal) => pitchMinute(goal.minute, goal.stoppageMinutes)).filter((minute) => minute !== '')
  const last = minutes.pop()

  if (last === undefined) {
    return count
  }

  return `${count}: ${minutes.length === 0 ? last : `${minutes.join(', ')} en ${last}`}`
}

/**
 * What follows a shown name that the whole name does not hold, without saying the player twice:
 * `voornaam Jan`. The whole name only when the two cannot be told apart.
 */
const givenNameSaid = ({ name, shortName }: PitchPlayerData, fullName: string) => {
  const { givenName = '', surname } = name
  const beforeShortName =
    shortName !== undefined && fullName.toLocaleLowerCase('nl').endsWith(` ${shortName.toLocaleLowerCase('nl')}`)
      ? fullName.slice(0, -shortName.length).trim()
      : ''
  const given = surname === '' ? beforeShortName : givenName

  return given === '' ? fullName : `voornaam ${given}`
}

/**
 * The sentence a screen reader hears for a player, such as "Bram Visser, rugnummer 1,
 * aanvoerder, doelpunt 12', gele kaart 27', eruit 62', 90 minuten". Every mark on the pitch has
 * a word in it, so no mark is the only sign. A player without a shirt number has his name and
 * no word about the number.
 *
 * `shownName` is for a player who is a link, whose sentence is its name: what is visible under
 * the disc has to be in it (WCAG 2.5.3). When the whole name does not hold it, as with `J. de
 * Vries`, the sentence starts with the shown name and then the given name. An opponent has his
 * whole name as `givenName` and no surname: his given name is what stands before the
 * `shortName`.
 */
export function pitchPlayerSentence(player: PitchPlayerData, shownName?: string | undefined): string {
  const fullName = pitchFullName(player.name)
  const lower = (text: string) => text.toLocaleLowerCase('nl')
  const parts =
    shownName === undefined || lower(fullName).includes(lower(shownName))
      ? [fullName]
      : [shownName, givenNameSaid(player, fullName)]

  if (player.shirtNumber !== null) {
    parts.push(`rugnummer ${player.shirtNumber}`)
  }

  if (player.uitblinker === true) {
    parts.push('uitblinker')
  }

  if (player.captain === true) {
    parts.push('aanvoerder')
  }

  parts.push(...goalGroups(player.goals ?? []).map(goalWords))

  if (player.card !== undefined) {
    parts.push(withMinute(cardWords[player.card.kind], player.card.minute, player.card.stoppageMinutes))
  }

  if (player.substitutedOffAt !== undefined) {
    parts.push(withMinute('eruit', player.substitutedOffAt))
  }

  parts.push(
    player.minutesPlayed === null
      ? 'minuten onbekend'
      : `${player.minutesPlayed} ${player.minutesPlayed === 1 ? 'minuut' : 'minuten'}`,
  )

  return parts.join(', ')
}

/**
 * The arc of the ring in degrees: where it starts (`minutesFrom`, the minute his minutes count
 * from) and how far it runs (the minutes he played). A full match is 360 degrees, whether it
 * lasted 90 or 120 minutes.
 */
export function pitchRingArc(player: PitchPlayerData, extraTime: boolean) {
  const length = extraTime ? 120 : 90
  const from = Math.min(Math.max(player.minutesFrom ?? 0, 0), length)
  const played = Math.min(Math.max(player.minutesPlayed ?? 0, 0), length - from)

  return { length: (played / length) * 360, start: (from / length) * 360 }
}

/** The mark for one kind of goals: the ball, with the number beside it from two goals on. */
const GoalMark = ({ group }: { group: readonly PitchPlayerGoal[] }) => (
  <span
    className={classNames(
      'hf-pitch-player-mark hf-pitch-player-mark-goal',
      group.length > 1 && 'hf-pitch-player-mark-count',
    )}
  >
    <MatchIcon name={group[0]?.ownGoal === true ? 'ownGoal' : 'goal'} />
    {group.length > 1 ? group.length : null}
  </span>
)

/**
 * What holds a player: one link to his page when he has one, for the disc with its marks and
 * the name together. The drawing is hidden from a screen reader, so the link is named by the
 * sentence beside it. Only the name is underlined (pitch-player.css).
 */
const Target = ({ children, href }: { children: ReactNode; href: string | undefined }) =>
  href === undefined ? (
    children
  ) : (
    <a className="hf-pitch-player-link" href={href}>
      {children}
    </a>
  )

/**
 * A player on the pitch: a round disc with the shirt number, a ring round it that shows the
 * minutes he played (an arc that starts at `minutesFrom`, the minute his minutes count from,
 * with a gap between disc and ring; no arc when nobody knows them), a mark for his goals (top
 * right, with their number from two on; own goals have a red ball and their own mark, and a
 * player with both kinds has the two marks side by side above the disc), the heaviest card (top
 * left), being substituted (bottom right) and the captain (an "A", bottom left), and his
 * surname in small letters under it (`PitchSurname`), with the mark of an Uitblinker after it
 * for the player with `uitblinker`. A long surname is never cut off, and a word of it breaks
 * only when it is wider than the pitch. It is a list item with one sentence for a screen reader
 * (`pitchPlayerSentence`); everything drawn is hidden from it. A player whose `name` has an
 * `href` is one link, named by that sentence, with only the name underlined. The pitch
 * (`MatchPitch`) puts it in place; on its own it is a column of disc and name. pitch-player.css
 * gives it its look.
 */
export const PitchPlayer = ({
  captain,
  card,
  cards,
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
  uitblinker,
  ...props
}: PitchPlayerProps) => {
  const player: PitchPlayerData = {
    captain,
    card,
    cards,
    goals,
    minutesFrom,
    minutesPlayed,
    name,
    shirtNumber,
    shortName,
    substitutedOffAt,
    uitblinker,
  }
  const arc = pitchRingArc(player, extraTime)
  const shownName = pitchShownName(name, lead, shortName)
  const marks = goalGroups(goals ?? [])

  return (
    <li
      {...props}
      className={classNames(
        'hf-pitch-player',
        ours ? 'hf-pitch-player-ours' : 'hf-pitch-player-theirs',
        marks.length > 1 && 'hf-pitch-player-both-goals',
        className,
      )}
      style={style}
    >
      <Target href={name.href}>
        <span className="hf-visually-hidden">
          {pitchPlayerSentence(player, name.href === undefined ? undefined : shownName)}
        </span>
        <span aria-hidden="true" className="hf-pitch-player-drawing">
          <PlayerDisc arc={arc} colour={colour} ours={ours} shirtNumber={shirtNumber}>
            {marks.length > 1 ? (
              <span className="hf-pitch-player-goals">
                {marks.map((group) => (
                  <GoalMark group={group} key={String(group[0]?.ownGoal === true)} />
                ))}
              </span>
            ) : (
              marks.map((group) => <GoalMark group={group} key="goals" />)
            )}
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
            <PitchSurname mark={uitblinker === true ? <WinnerMark /> : undefined} name={shownName} />
          </span>
        </span>
      </Target>
    </li>
  )
}
