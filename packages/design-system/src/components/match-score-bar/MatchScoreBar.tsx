import type { ComponentPropsWithoutRef, CSSProperties } from 'react'

import { classNames } from '../classNames'
import { Heading, type HeadingLevel } from '../heading/Heading'
import { outcomeOf } from '../outcome'
import { type ScoreBarGoal, scoreBarLayout } from './score-bar'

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

/** Below this share of the bar there is no room for the score in small letters. */
const labelMinimumShare = 10

/**
 * A score with more digits needs a wider piece before it shows: "10–0" and "10–10" have a class
 * of their own, and "1–0" has none.
 */
const scoreWidthClass = (score: string) =>
  score.length > 4 ? 'hf-match-score-bar-score-wider' : score.length > 3 ? 'hf-match-score-bar-score-wide' : undefined

/** The score of a piece from the home club's side, with a dash or in words. */
const scoreOf = (home: boolean, piece: { goalsAgainst: number; goalsFor: number }, dash = '–') =>
  home ? `${piece.goalsFor}${dash}${piece.goalsAgainst}` : `${piece.goalsAgainst}${dash}${piece.goalsFor}`

/**
 * How the score stood during the match, as a thin bar with a piece for each score: green while
 * sc Heerenveen was ahead, grey when it was level and red when it was behind, at home and
 * away. Every score names the home club first. It is written as small text above a piece,
 * where the piece is wide enough for it at the size of the text, and under the bar is a mark
 * every 15 minutes. Where the bar is too narrow for every number under the marks, as with
 * large text, only some marks have one, such as 0, 45 and 90,
 * and no two numbers touch. The bar and its marks are hidden from a screen reader; a text that
 * only they hear names the two clubs, the home club first, and gives the score of every piece
 * with its minutes. The pieces are the only place where colour means something, and the text
 * beside them says the same, so colour is never the only sign. match-score-bar.css gives it its
 * look.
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
    .map((piece) => `${scoreOf(home, piece, ' tegen ')} van minuut ${piece.minuteStart} tot ${piece.minuteEnd}`)
    .join('; ')
  const clubs = home ? `${ourClub} tegen ${opponent}` : `${opponent} tegen ${ourClub}`

  return (
    <div {...props} className={classNames('hf-match-score-bar', className)}>
      <Heading appearance={4} level={headingLevel}>
        Wedstrijdverloop
      </Heading>
      <div aria-hidden="true" className="hf-match-score-bar-graphic">
        <div className="hf-match-score-bar-scores">
          {segments.map((piece) =>
            piece.end - piece.start >= labelMinimumShare ? (
              <span
                className={classNames('hf-match-score-bar-score', scoreWidthClass(scoreOf(home, piece)))}
                key={piece.start}
                style={{ '--hf-score-end': `${piece.end}%`, '--hf-score-start': `${piece.start}%` } as CSSProperties}
              >
                <span className="hf-match-score-bar-score-text">{scoreOf(home, piece)}</span>
              </span>
            ) : null,
          )}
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
