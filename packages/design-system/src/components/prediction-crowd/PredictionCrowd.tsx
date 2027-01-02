import { formatNumber } from '../../number'
import { BarList } from '../bar-list/BarList'
import { DotLine } from '../dot-line/DotLine'
import { Heading, type HeadingLevel } from '../heading/Heading'
import { type KeyFigure, KeyFigures } from '../key-figures/KeyFigures'
import { ShowAll } from '../show-all/ShowAll'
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
  /**
   * The short form, for a narrow column: the three most predicted scores and the score that was
   * played, without a heading above them, and after a button the other scores, the row `rest`
   * and the figures. The other scores come in the same list, under the rows already there.
   * Without anything more there is no button.
   */
  folded?: boolean | undefined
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
  /** The row that counts the other scores together. The short form always folds it away. */
  rest?: boolean | undefined
}

/** How many of the most predicted scores the short form shows. */
const foldedScores = 3

const outcomeWords = { draw: 'Gelijk', loss: 'Verlies', win: 'Winst' } as const

/** The tone of each outcome, for the colour of its words. */
const outcomeTones = { draw: 'neutral', loss: 'negative', win: 'positive' } as const

/**
 * What a group of supporters predicted for one match, without a name: a line with how many
 * predicted, and from the kick-off the outcome bar with its words and the list of the most
 * predicted scores. After the match the key figures stand on top. The row of the score that
 * was played is marked, with the score in bold. The colours are never the only sign: the
 * outcome that was played carries the word "uitslag", and so does the row of the score, for a
 * screen reader only, so the row keeps one line (issue 1946). It has no card or heading of its
 * own, so the page puts it in the card of the game. With `folded` it is short, and the rest
 * comes with a button (`ShowAll`).
 */
export const PredictionCrowd = ({
  children,
  figures,
  folded = false,
  headingLevel = 3,
  outcomes,
  scores = [],
}: PredictionCrowdProps) => {
  const legend =
    outcomes === undefined
      ? []
      : (['win', 'draw', 'loss'] as const).map((key) => {
          const count = { draw: outcomes.draws, loss: outcomes.losses, win: outcomes.wins }[key]

          return (
            <span className={`hf-chart-tone-${outcomeTones[key]} hf-chart-tone-text`} key={key}>
              {`${outcomeWords[key]} ${formatNumber(count)}${outcomes.actual === key ? ' (uitslag)' : ''}`}
            </span>
          )
        })

  const shown = folded
    ? scores.filter(({ actual, rest }, index) => actual === true || (rest !== true && index < foldedScores))
    : scores
  const hidden = scores.filter((score) => !shown.includes(score))
  const keyFigures = figures === undefined ? null : <KeyFigures figures={figures} />
  const list = (rows: readonly PredictionCrowdScore[]) =>
    rows.length === 0 ? null : (
      <BarList
        aria-label="Meest voorspelde eindstanden, met hoe vaak"
        rows={rows.map(({ actual, count, label }) => ({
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
    )
  // The rows that stand while it is closed come first, so they stay where they are.
  const ordered = [...shown, ...hidden]
  const moreLabel =
    hidden.length === 0
      ? 'Toon de cijfers'
      : keyFigures === null
        ? 'Toon alle voorspellingen'
        : 'Toon alle eindstanden en cijfers'

  return (
    <>
      {folded ? null : keyFigures}
      <Text>{children}</Text>
      {outcomes === undefined ? null : (
        <>
          <SplitBar
            parts={[
              { count: outcomes.wins, letter: 'W', tone: 'positive' },
              { count: outcomes.draws, letter: 'G', tone: 'neutral' },
              { count: outcomes.losses, letter: 'V', tone: 'negative' },
            ]}
          />
          <Text>
            <DotLine parts={legend} />
          </Text>
        </>
      )}
      {folded || scores.length === 0 ? null : (
        <Heading appearance={3} level={headingLevel}>
          Meest voorspelde eindstanden
        </Heading>
      )}
      {folded ? (
        <ShowAll later={keyFigures} moreLabel={moreLabel} shown={shown.length} total={ordered.length}>
          {list(ordered)}
        </ShowAll>
      ) : (
        list(scores)
      )}
    </>
  )
}
