import { type ComponentPropsWithoutRef, type ReactNode } from 'react'

import { classNames } from '../classNames'
import { Dot } from '../dot-line/DotLine'
import { Heading, type HeadingLevel } from '../heading/Heading'
import { MatchIcon } from '../match-icon/MatchIcon'
import { pitchMinute, type PitchPlayerCard, type PitchPlayerGoal, pitchRingArc } from '../match-pitch/PitchPlayer'
import { PlayerDisc } from '../match-pitch/PlayerDisc'
import { markWords, PlayerMarks } from '../match-pitch/PlayerMarks'
import { type MatchPlayerName } from '../match-timeline/MatchTimeline'
import { PlayerName } from '../player-name/PlayerName'
import { WinnerWord } from '../winner/WinnerWord'

/** A player who sat on the bench and did not come on. */
export type MatchBenchPlayer = {
  name: MatchPlayerName
  /** His shirt number, or empty for a player without one. */
  shirtNumber: null | number
}

/** A substitute who came on, with what he did. */
export type MatchSubstitute = {
  /** All his cards, in the order of the clock. Leave it out for none. */
  cards?: readonly PitchPlayerCard[] | undefined
  /** His goals after he came on, in the order of the clock. Leave it out for none. */
  goals?: readonly PitchPlayerGoal[] | undefined
  /** The minute he came on, or `null` when nobody knows it. */
  minute: null | number
  /**
   * The minute the ring starts at, when that is not `minute`: a substitute who came on in
   * minute 46 counts from half time, so from 45.
   */
  minutesFrom?: number | undefined
  /** The minutes he played. The ring shows them; `null` when nobody knows them. */
  minutesPlayed: null | number
  name: MatchPlayerName
  /** The player he replaced. */
  playerOut: MatchPlayerName
  /** His shirt number, or empty for a player without one: the disc then has no figure. */
  shirtNumber: null | number
  /** The minutes of added time after `minute`, as the 2 of 90+2. */
  stoppageMinutes?: number | undefined
  /**
   * Whether the supporters graded him the Uitblinker of the match: the mark and the word stand
   * after his name and the sentence has the word.
   */
  uitblinker?: boolean | undefined
}

export type MatchSubstitutesProps = Omit<ComponentPropsWithoutRef<'section'>, 'children'> & {
  /**
   * The players who sat on the bench and did not come on, in the order they are shown: the
   * caller puts them in the order of the shirt numbers. They follow the substitutes in the
   * same list. Leave it out, or give none, for a team whose bench we do not know.
   */
  bench?: readonly MatchBenchPlayer[] | undefined
  /**
   * Whether we don't know who stayed on the bench of this team. The sentence "Wie op de bank
   * bleef, weten we niet." then stands under the substitutes, so a bench we do not know
   * doesn't look like an empty bench.
   */
  benchUnknown?: boolean | undefined
  /**
   * The colour of the opponent's club as `#rrggbb`: the discs are filled with it. Without it,
   * and for sc Heerenveen, they look as they do without it.
   */
  colour?: string | undefined
  /** Whether the match went into extra time: the rings then run to 120 minutes, not 90. */
  extraTime?: boolean | undefined
  /** The level of the heading "Wissels <team>" in the structure of the page. */
  headingLevel: Exclude<HeadingLevel, 1>
  /** Whether the team is sc Heerenveen: the disc is filled for them. */
  ours: boolean
  /**
   * The substitutes who came on, in any order: the list puts them in the order of the clock. A
   * player on the bench who did not come on is in `bench`, not here.
   */
  substitutes: readonly MatchSubstitute[]
  /** The name of the team. */
  team: string
}

const fullName = (name: MatchPlayerName) =>
  [name.givenName, name.surname].filter((part) => part !== undefined && part !== '').join(' ')

/** The minute with the added time, as `85` or `90+2`, for the sentence. */
const minuteWords = (minute: number, stoppageMinutes?: number | undefined) =>
  stoppageMinutes === undefined || stoppageMinutes === 0 ? `${minute}` : `${minute}+${stoppageMinutes}`

/**
 * A moment as a number to sort on: 45+2 comes after 45 and before 46. A moment without a
 * minute comes last.
 */
const clock = (minute: null | number, stoppageMinutes?: number | undefined) =>
  minute === null ? Number.MAX_VALUE : minute + (stoppageMinutes ?? 0) / 100

/**
 * The sentence a screen reader hears for a player on the bench who did not come on, such as
 * "Jan Jansen, rugnummer 12, niet ingevallen". Without a shirt number there is no word about
 * it.
 */
export function benchSentence(player: MatchBenchPlayer): string {
  const number = player.shirtNumber === null ? [] : [`rugnummer ${player.shirtNumber}`]

  return [fullName(player.name), ...number, 'niet ingevallen'].join(', ')
}

/**
 * The sentence a screen reader hears for a substitute, such as "Sven Kuipers, rugnummer 2,
 * doelpunt in minuut 85, erin in minuut 62 voor Lars Dijkstra". The order is the one of the
 * drawing: the name, his goals and his cards first, the substitution last, so a mark can only
 * be his.
 * Every mark in the line has a word in it, so no mark is the only sign.
 */
export function substituteSentence(substitute: MatchSubstitute): string {
  const parts = [fullName(substitute.name)]

  if (substitute.shirtNumber !== null) {
    parts.push(`rugnummer ${substitute.shirtNumber}`)
  }

  if (substitute.uitblinker === true) {
    parts.push('uitblinker')
  }

  parts.push(...markWords({ cards: substitute.cards ?? [], goals: substitute.goals ?? [] }))

  const when =
    substitute.minute === null ? '' : ` in minuut ${minuteWords(substitute.minute, substitute.stoppageMinutes)}`

  parts.push(`erin${when} voor ${fullName(substitute.playerOut)}`)

  return parts.join(', ')
}

/**
 * The line of a substitute, one link to the page of the player when he has one. The drawing is
 * hidden from a screen reader, so the link is named by the sentence beside it; a link on the
 * name in the drawing would be a link inside what is hidden. The name in it is underlined and
 * in the colour of a link (match-substitutes.css), the rest of the line is not.
 */
const Line = ({ children, href }: { children: ReactNode; href: string | undefined }) =>
  href === undefined ? (
    children
  ) : (
    <a className="hf-match-substitutes-link" href={href}>
      {children}
    </a>
  )

/**
 * The substitutes of one team, under a heading "Wissels <team>", in one list. First those who
 * came on: each has a disc with the shirt number and a ring like the one on the pitch, without
 * the quiet track under it, and his name. The ring starts at the minute he came on, or at
 * `minutesFrom` when that is given. The Uitblinker has `Winner.Word` behind his name. His goals
 * and his cards follow on the same line (`PlayerMarks`), each as an icon with its minute, after
 * a dot. Under that, in small letters, is the substitution: the icon "erin", the minute and
 * "voor <name>". Right after them stand the players who stayed on the bench, with only the
 * shirt number and name, without a disc, a ring or minutes, since they did not play. A team
 * where nobody came on says "Geen wissels." above its bench. With `benchUnknown` it says under
 * the list that we don't know who stayed on the bench. The list has a name for a screen reader
 * and one sentence for each line (`substituteSentence`, `benchSentence`); everything drawn is
 * hidden from it. Put the lists of the two teams in `MatchSubstitutes.Group`, which puts them
 * side by side from 22 rem wide. match-substitutes.css gives it its look.
 */
export const MatchSubstitutes = ({
  bench = [],
  benchUnknown = false,
  className,
  colour,
  extraTime = false,
  headingLevel,
  ours,
  substitutes,
  team,
  ...props
}: MatchSubstitutesProps) => {
  const ordered = [...substitutes].sort(
    (a, b) => clock(a.minute, a.stoppageMinutes) - clock(b.minute, b.stoppageMinutes),
  )

  return (
    <section {...props} className={classNames('hf-match-substitutes', className)}>
      <Heading appearance={4} level={headingLevel}>
        Wissels {team}
      </Heading>
      {ordered.length === 0 ? <p className="hf-meta hf-match-substitutes-none">Geen wissels.</p> : null}
      {ordered.length === 0 && bench.length === 0 ? null : (
        <ul aria-label={`Wissels ${team}`} className="hf-match-substitutes-list" role="list">
          {ordered.map((substitute, index) => (
            <li key={substitute.shirtNumber ?? `no-number-${index}`}>
              <Line href={substitute.name.href}>
                <span className="hf-visually-hidden">{substituteSentence(substitute)}</span>
                <span aria-hidden="true" className="hf-match-substitutes-line">
                  <PlayerDisc
                    arc={pitchRingArc(
                      {
                        // Without a minute the ring has no start, so it has no arc.
                        minutesFrom: substitute.minutesFrom ?? substitute.minute ?? 0,
                        minutesPlayed: substitute.minute === null ? null : substitute.minutesPlayed,
                        name: substitute.name,
                        shirtNumber: substitute.shirtNumber,
                      },
                      extraTime,
                    )}
                    colour={colour}
                    ours={ours}
                    shirtNumber={substitute.shirtNumber}
                  />
                  <span className="hf-match-substitutes-text">
                    <span className="hf-match-substitutes-title">
                      <PlayerName givenName={substitute.name.givenName} surname={substitute.name.surname} />
                      {substitute.uitblinker === true ? (
                        <>
                          <Dot className="hf-meta" />
                          <WinnerWord />
                        </>
                      ) : null}
                      <PlayerMarks cards={substitute.cards ?? []} goals={substitute.goals ?? []} />
                    </span>
                    <span className="hf-meta hf-match-substitutes-detail">
                      <MatchIcon name="in" />
                      {substitute.minute === null
                        ? ''
                        : ` ${pitchMinute(substitute.minute, substitute.stoppageMinutes)}`}{' '}
                      voor {fullName(substitute.playerOut)}
                    </span>
                  </span>
                </span>
              </Line>
            </li>
          ))}
          {bench.map((player, index) => (
            <li className="hf-match-substitutes-bench" key={`bench-${player.shirtNumber ?? 'no-number'}-${index}`}>
              <Line href={player.name.href}>
                <span className="hf-visually-hidden">{benchSentence(player)}</span>
                <span aria-hidden="true" className="hf-match-substitutes-bench-line">
                  <span className="hf-match-substitutes-bench-number">{player.shirtNumber}</span>
                  <PlayerName givenName={player.name.givenName} surname={player.name.surname} />
                </span>
              </Line>
            </li>
          ))}
        </ul>
      )}
      {benchUnknown ? <p className="hf-meta hf-match-substitutes-none">Wie op de bank bleef, weten we niet.</p> : null}
    </section>
  )
}

export type MatchSubstitutesGroupProps = ComponentPropsWithoutRef<'div'>

/**
 * The substitutes of the two teams together: side by side from 22 rem wide, and one under the
 * other below that, in the order you give them. A single team takes the full width. It only
 * works with `MatchSubstitutes` in it, so it is written as `MatchSubstitutes.Group`.
 */
const Group = ({ children, className, ...props }: MatchSubstitutesGroupProps) => (
  <div {...props} className={classNames('hf-match-substitutes-group', className)}>
    <div className="hf-match-substitutes-columns">{children}</div>
  </div>
)

// The name in React's developer tools and in the code examples in Storybook.
Group.displayName = 'MatchSubstitutes.Group'

MatchSubstitutes.Group = Group
