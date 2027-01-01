import { type ComponentPropsWithoutRef, type CSSProperties, Fragment } from 'react'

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

/** The words of the legend, in its order: from ahead to behind. */
const legend = [
  ['win', 'Voorsprong'],
  ['draw', 'Gelijk'],
  ['loss', 'Achterstand'],
] as const

/** The letter of a piece and of its square in the legend: voor, gelijk and achter. */
const letters = { draw: 'G', loss: 'A', win: 'V' } as const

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
 * as 0, 45 and 90, and no two numbers touch. Under the marks is a legend with a square and a
 * word for each colour in this bar, so a bar without a goal has one word. Each piece and its
 * square have a letter, V, G or A, so colour is not the only sign on screen either. A piece too
 * narrow for its letter has none, as it has no score. The bar, its marks
 * and the legend are hidden from a screen reader; a text that only they hear names the two
 * clubs, the home club first, and gives the score of every piece with its minutes, so colour is
 * never the only sign. In forced colours there is no legend, because a lead and a deficit have
 * the same colour there. match-score-bar.css gives it its look.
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
  const outcomes = new Set(segments.map((piece) => outcomeOf(piece.goalsFor, piece.goalsAgainst)))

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
          {segments.map((piece) => {
            const outcome = outcomeOf(piece.goalsFor, piece.goalsAgainst)

            return (
              <span
                className={classNames('hf-match-score-bar-piece', `hf-match-score-bar-${outcome}`)}
                key={piece.start}
                style={{ '--hf-score-end': `${piece.end}%`, '--hf-score-start': `${piece.start}%` } as CSSProperties}
              >
                <span className="hf-match-score-bar-letter">{letters[outcome]}</span>
              </span>
            )
          })}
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
      <p aria-hidden="true" className="hf-meta hf-table-legend hf-match-score-bar-legend">
        {legend
          .filter(([outcome]) => outcomes.has(outcome))
          .map(([outcome, word]) => (
            <Fragment key={outcome}>
              <span className={classNames('hf-table-legend-item', `hf-match-score-bar-${outcome}`)}>
                <span className="hf-match-score-bar-swatch">{letters[outcome]}</span>
                {word}
              </span>{' '}
            </Fragment>
          ))}
      </p>
      <p className="hf-visually-hidden">
        Stand per moment, {clubs}: {description}.
      </p>
    </div>
  )
}
