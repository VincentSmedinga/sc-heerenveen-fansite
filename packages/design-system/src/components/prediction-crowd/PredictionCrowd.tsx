import { formatNumber } from '../../number'
import { BarList } from '../bar-list/BarList'
import { DotLine } from '../dot-line/DotLine'
import { Heading, type HeadingLevel } from '../heading/Heading'
import { type KeyFigure, KeyFigures } from '../key-figures/KeyFigures'
import { SplitBar } from '../split-bar/SplitBar'
import { Text } from '../text/Text'

/** How supporters predicted the outcome of the match, for sc Heerenveen. */
export type PredictionCrowdOutcomes = {
  /** The outcome that was played, when the match is over. It is marked in words. */
  actual?: 'draw' | 'loss' | 'win' | undefined
  draws: number
  losses: number
  wins: number
}

export type PredictionCrowdProps = {
  /** The line that says how many supporters predicted, and what comes next. */
  children: string
  /** Figures about the match that is over, such as the average prediction. Two to four. */
  figures?: readonly KeyFigure[] | undefined
  /** The level of the heading above the list of scores. */
  headingLevel?: Exclude<HeadingLevel, 1>
  /** The share of win, draw and loss, from the kick-off. */
  outcomes?: PredictionCrowdOutcomes | undefined
  /** The most predicted final scores, the most predicted first, from the kick-off. */
  scores?: readonly PredictionCrowdScore[] | undefined
}

/** One row of the most predicted final scores. */
export type PredictionCrowdScore = {
  /** Whether this is the score that was played. Its row is marked, also for a screen reader. */
  actual?: boolean | undefined
  /** How many supporters predicted it. */
  count: number
  /** The score as it is shown, home first, such as `2–1`, or `anders`. */
  label: string
}

const outcomeWords = { draw: 'Gelijk', loss: 'Verlies', win: 'Winst' } as const

/**
 * What a group of supporters predicted for one match, without a name: a line with how many
 * predicted, and from the kick-off the outcome bar with its words and the list of the most
 * predicted scores. After the match the key figures stand on top. The row of the score that
 * was played is marked, with the score in bold. The colours are never the only sign: the
 * outcome that was played carries the word "uitslag", and so does the row of the score, for a
 * screen reader only, so the row keeps one line (issue 1946). It has no card or heading of its
 * own, so the page puts it in the card of the game.
 */
export const PredictionCrowd = ({ children, figures, headingLevel = 3, outcomes, scores }: PredictionCrowdProps) => {
  const legend =
    outcomes === undefined
      ? []
      : (['win', 'draw', 'loss'] as const).map((key) => {
          const count = { draw: outcomes.draws, loss: outcomes.losses, win: outcomes.wins }[key]

          return `${outcomeWords[key]} ${formatNumber(count)}${outcomes.actual === key ? ' (uitslag)' : ''}`
        })

  return (
    <>
      {figures === undefined ? null : <KeyFigures figures={figures} />}
      <Text>{children}</Text>
      {outcomes === undefined ? null : (
        <>
          <SplitBar
            parts={[
              { count: outcomes.wins, tone: 'positive' },
              { count: outcomes.draws, tone: 'neutral' },
              { count: outcomes.losses, tone: 'negative' },
            ]}
          />
          <Text>
            <DotLine parts={legend} />
          </Text>
        </>
      )}
      {scores === undefined || scores.length === 0 ? null : (
        <>
          <Heading appearance={3} level={headingLevel}>
            Meest voorspelde eindstanden
          </Heading>
          <BarList
            aria-label="Meest voorspelde eindstanden, met hoe vaak"
            rows={scores.map(({ actual, count, label }) => ({
              highlight: actual === true,
              label:
                actual === true ? (
                  <>
                    <strong>{label}</strong>
                    <span className="hf-visually-hidden"> (uitslag)</span>
                  </>
                ) : (
                  label
                ),
              value: count,
            }))}
          />
        </>
      )}
    </>
  )
}
