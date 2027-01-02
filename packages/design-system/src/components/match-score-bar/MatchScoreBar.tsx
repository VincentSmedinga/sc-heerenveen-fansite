import type { ComponentPropsWithoutRef, CSSProperties } from 'react'

import { homeFirst } from '../../score'
import { classNames } from '../classNames'
import { Heading, type HeadingLevel } from '../heading/Heading'
import { outcomeOf } from '../outcome'
import { type ScoreBarGoal, scoreBarLayout, scoreSize } from './score-bar'

/** A goal in the match, as the bar needs it. */
export type MatchScoreBarGoal = ScoreBarGoal

export type MatchScoreBarProps = Omit<ComponentPropsWithoutRef<'div'>, 'children'> & {
  /**
   * Whether the match went into extra time. The bar then runs to 120 minutes, with a dashed
   * line where extra time begins.
   */
  extraTime?: boolean | undefined
  /**
   * The goals, in any order. `ours` is whether sc Heerenveen gains from the goal, so an own
   * goal of sc Heerenveen has `ours: false` and an own goal of the opponent has `ours: true`.
   * A goal in added time has the minute it follows (45 or 90) and `stoppageMinutes`.
   */
  goals: readonly MatchScoreBarGoal[]
  /** The level of the heading "Wedstrijdverloop" in the structure of the page. */
  headingLevel: HeadingLevel
  /** Whether sc Heerenveen plays at home. The home club is named first, in every score. */
  home: boolean
  /** The name of the opponent, for the text that a screen reader hears. */
  opponent: string
}

const ourClub = 'sc Heerenveen'

/**
 * A score with more digits needs a wider piece before it shows: "10–0" and "10–10" have a class
 * of their own, and "1–0" has none.
 */
const scoreWidthClasses = {
  narrow: undefined,
  wide: 'hf-match-score-bar-score-wide',
  wider: 'hf-match-score-bar-score-wider',
} as const

/** The score of a piece from the home club's side, with a dash or in words. */
const scoreOf = (home: boolean, piece: { goalsAgainst: number; goalsFor: number }, dash = '–') =>
  homeFirst(home, piece.goalsFor, piece.goalsAgainst).join(dash)

/**
 * How the score stood during the match, as a thin bar with a piece for each score: green while
 * sc Heerenveen was ahead, grey when it was level and red when it was behind, at home and away.
 * Every score names the home club first. It is written as small text above its piece, and shows
 * only where the piece is wide enough for it at the size of the text, so a score is never cut
 * off. Where two scores could come too close, one of the two needs a wider piece, so two never
 * touch. Under the bar is a mark every 15 minutes. Where the bar is too narrow for every
 * number under the marks, as with large text, only some marks have one, such
 * as 0, 45 and 90, and no two numbers touch. The pieces have no letter and there is no legend,
 * unlike the other green, grey and red bars: the scorers with their minutes are on the same
 * page as this bar (#3097). The bar and its marks are hidden from a screen reader; a text that
 * only they hear names the two clubs, the home club first, and gives the score of every piece
 * with its minutes. match-score-bar.css gives it its look.
 */
export const MatchScoreBar = ({
  className,
  extraTime = false,
  goals,
  headingLevel,
  home,
  opponent,
  ...props
}: MatchScoreBarProps) => {
  const { extraTimeStart, segments, ticks } = scoreBarLayout(goals, extraTime)
  const description = segments
    .map((piece) => {
      const when =
        piece.minuteEnd === null
          ? `vanaf minuut ${piece.minuteStart}`
          : `van minuut ${piece.minuteStart} tot ${piece.minuteEnd}`

      return `${scoreOf(home, piece, ' tegen ')} ${when}`
    })
    .join('; ')
  const clubs = homeFirst(home, ourClub, opponent).join(' tegen ')

  return (
    <div {...props} className={classNames('hf-match-score-bar', className)}>
      <Heading className="hf-visually-hidden" level={headingLevel}>
        Wedstrijdverloop
      </Heading>
      <div aria-hidden="true" className="hf-match-score-bar-graphic">
        <div className="hf-match-score-bar-scores">
          {segments.map((piece) => (
            <span
              className={classNames(
                'hf-match-score-bar-score',
                `hf-match-score-bar-${outcomeOf(piece.goalsFor, piece.goalsAgainst)}`,
                scoreWidthClasses[scoreSize(piece.goalsFor, piece.goalsAgainst)],
                piece.roomy && 'hf-match-score-bar-score-roomy',
              )}
              key={piece.start}
              style={{ '--hf-score-end': `${piece.end}%`, '--hf-score-start': `${piece.start}%` } as CSSProperties}
            >
              <span className="hf-match-score-bar-score-text">{scoreOf(home, piece)}</span>
            </span>
          ))}
        </div>
        <div className="hf-match-score-bar-pieces">
          {segments.map((piece) => (
            <span
              className={classNames(
                'hf-match-score-bar-piece',
                `hf-match-score-bar-${outcomeOf(piece.goalsFor, piece.goalsAgainst)}`,
              )}
              key={piece.start}
              style={{ '--hf-score-end': `${piece.end}%`, '--hf-score-start': `${piece.start}%` } as CSSProperties}
            />
          ))}
        </div>
        <div className={classNames('hf-match-score-bar-ticks', extraTime && 'hf-match-score-bar-ticks-extra-time')}>
          {ticks.map((tick) => (
            <span
              className={classNames(
                'hf-match-score-bar-tick',
                tick.level > 0 && `hf-match-score-bar-tick-level-${tick.level}`,
              )}
              key={tick.minute}
              style={{ '--hf-tick-position': `${tick.position}%` } as CSSProperties}
            >
              <span className="hf-match-score-bar-minute">{tick.minute}</span>
            </span>
          ))}
        </div>
        {extraTimeStart === null ? null : (
          <span
            className="hf-match-score-bar-extra-time"
            style={{ '--hf-tick-position': `${extraTimeStart}%` } as CSSProperties}
          />
        )}
      </div>
      <p className="hf-visually-hidden">
        Stand per moment, {clubs}: {description}.
      </p>
    </div>
  )
}
