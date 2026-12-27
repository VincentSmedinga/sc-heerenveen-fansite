import type { ComponentPropsWithoutRef } from 'react'

import { Fragment } from 'react'

import { classNames } from '../classNames'
import { DotLine } from '../dot-line/DotLine'
import { Tag } from '../tag/Tag'

/** How well a part of a prediction did, from the best to the worst. */
export const predictionOutcomes = ['exact', 'outcome', 'goals', 'none'] as const

export type PredictionOutcome = (typeof predictionOutcomes)[number]

/** The words for each outcome. A mark never stands without its word. */
export const outcomeWords: Record<PredictionOutcome, string> = {
  exact: 'Alles goed',
  goals: 'Eén getal goed',
  none: 'Niets goed',
  outcome: 'Uitslag goed',
}

/**
 * The mark of an outcome: a filled circle with a tick, a circle half filled, a circle a quarter
 * filled and an empty circle with a dash. The shape differs for each outcome, so the marks
 * differ without colour, and the word stands next to it.
 */
export const OutcomeMark = ({ outcome }: { outcome: PredictionOutcome }) => (
  <svg aria-hidden="true" className="hf-outcome-mark" fill="none" focusable="false" viewBox="0 0 16 16">
    {outcome === 'exact' ? (
      <>
        <circle cx="8" cy="8" fill="currentColor" r="7" />
        <path d="m4.75 8.25 2.25 2.25 4.25-4.5" stroke="var(--hf-colour-background-page)" strokeWidth="1.75" />
      </>
    ) : (
      <>
        <circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeWidth="1.5" />
        {outcome === 'outcome' ? <path d="M8 1.5a6.5 6.5 0 0 1 0 13Z" fill="currentColor" /> : null}
        {outcome === 'goals' ? <path d="M8 1.5A6.5 6.5 0 0 1 14.5 8H8Z" fill="currentColor" /> : null}
        {outcome === 'none' ? <path d="M5 8h6" stroke="currentColor" strokeWidth="1.5" /> : null}
      </>
    )}
  </svg>
)
OutcomeMark.displayName = 'OutcomeMark'

/** A block of the list: one match with its two parts. */
export type PredictionOutcomeBlock = {
  /** The day, such as `za 21 november`. */
  date: string
  /** The clubs, such as `sc Heerenveen – Fortuna Sittard`. */
  match: string
  parts: readonly PredictionOutcomePart[]
  /** The points of the whole match. */
  total: number
}

/** One part of a match, Rust or Eind, with what was predicted and what was played. */
export type PredictionOutcomePart = {
  /** What the fan predicted, such as `4–1`. */
  guess: string
  label: 'Eind' | 'Rust'
  outcome: PredictionOutcome
  /** The points of this part. */
  points: number
  /** What was played, such as `3–0`. */
  result: string
}

export type PredictionOutcomesProps = Omit<ComponentPropsWithoutRef<'ul'>, 'children'> & {
  items: readonly PredictionOutcomeBlock[]
}

const plus = (points: number) => `+${points}`

/**
 * The list of what a fan predicted, one block for each match that has points: the day and the
 * clubs with the total, and under it a line for Rust and one for Eind. A line says what the fan
 * predicted and what was played, and then how well it went, with a mark and a word and the
 * points. The word carries the meaning; the mark and the colour only add to it. Nothing is cut
 * short: a long club name wraps, and with little room, as with large text, the outcome goes
 * under the scores.
 */
export function PredictionOutcomes({ className, items, ...props }: PredictionOutcomesProps) {
  return (
    <ul className={classNames('hf-prediction-outcomes', className)} {...props}>
      {items.map((item) => (
        <li className="hf-prediction-outcomes-block" key={`${item.date}-${item.match}`}>
          <div className="hf-prediction-outcomes-head">
            <div className="hf-prediction-outcomes-match">
              <span className="hf-meta">{item.date}</span>
              <span>{item.match}</span>
            </div>
            <span className="hf-prediction-outcomes-total">
              <span className="hf-visually-hidden">Samen: </span>
              <Tag tone="highlight">{plus(item.total)}</Tag>
              <span className="hf-visually-hidden"> punten</span>
            </span>
          </div>
          <ul className="hf-prediction-outcomes-parts">
            {item.parts.map((part) => (
              <li
                className={classNames(
                  'hf-prediction-outcomes-part',
                  part.outcome === 'none' && 'hf-prediction-outcomes-part-none',
                )}
                key={part.label}
              >
                <span className="hf-prediction-outcomes-label">{part.label}</span>
                <span className="hf-prediction-outcomes-scores">
                  <DotLine
                    parts={[
                      <Fragment key="guess">
                        jij <strong>{part.guess}</strong>
                      </Fragment>,
                      <Fragment key="result">
                        uitslag <strong>{part.result}</strong>
                      </Fragment>,
                    ]}
                  />
                </span>
                <span className="hf-prediction-outcomes-outcome">
                  <OutcomeMark outcome={part.outcome} />
                  {outcomeWords[part.outcome]}{' '}
                  <span>
                    <Tag tone="highlight">{plus(part.points)}</Tag>
                    <span className="hf-visually-hidden"> punten</span>
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ul>
  )
}
PredictionOutcomes.displayName = 'PredictionOutcomes'

export type OutcomeKeyProps = Omit<ComponentPropsWithoutRef<'ul'>, 'children'> & {
  /** What each of the four outcomes means, in a few words. */
  explanations: Record<PredictionOutcome, string>
}

/**
 * The key to the four outcomes: the mark and the word of each, with a short line about what it
 * means. It goes with a list of `PredictionOutcomes`.
 */
export const OutcomeKey = ({ className, explanations, ...props }: OutcomeKeyProps) => (
  <ul className={classNames('hf-outcome-key', className)} {...props}>
    {predictionOutcomes.map((outcome) => (
      <li className={classNames('hf-outcome-key-item', outcome === 'none' && 'hf-outcome-key-none')} key={outcome}>
        <OutcomeMark outcome={outcome} />
        <strong>{outcomeWords[outcome]}</strong> <span>{explanations[outcome]}</span>
      </li>
    ))}
  </ul>
)
OutcomeKey.displayName = 'OutcomeKey'
