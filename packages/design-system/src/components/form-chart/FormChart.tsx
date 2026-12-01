import type { ComponentPropsWithoutRef } from 'react'

import { BarChart } from '../bar-chart/BarChart'
import { classNames } from '../classNames'
import { MarkRow } from '../mark-row/MarkRow'
import { Strong } from '../strong/Strong'
import { averagesOf, formatAverage, formOf, type FormResult, type PointsPerWin, slots } from './form'
import { FormKey } from './FormKey'

/** A season to hold the line against: its name, its results and its league if another. */
export type FormChartPrevious = {
  /** The league of that season when it is another, such as `Eerste divisie`. */
  league?: string | undefined
  /** The name of the season, such as `2025/26`: the key and the tooltip say it. */
  name: string
  /** Its matches, the oldest first, as `W`, `G` or `V`. More matches add places. */
  results: readonly FormResult[]
}

export type FormChartProps = Omit<ComponentPropsWithoutRef<'div'>, 'children' | 'results'> & {
  /** A form chart has no children: everything it shows comes from the props below. */
  children?: never
  /** The number of matches in the season. The default is 34, the matches of the Eredivisie. */
  matches?: number
  /**
   * The points of a win, which set the height of its bar, the scale, the line and the key. The
   * default is 3; a season before 1995/96 gave 2.
   */
  pointsPerWin?: PointsPerWin
  /**
   * Another season to hold the line against, as a dotted line in sand through the same
   * places: the same average, counted with the same `pointsPerWin`. The chart has a place for
   * each match of the longer of the two. The key names it, and the tooltip gives both averages,
   * each with its season (`season` for this one).
   */
  previous?: FormChartPrevious | undefined
  /** The matches played so far, the oldest first, as `W` (won), `G` (drawn) or `V` (lost). */
  results: readonly FormResult[]
  /** The name of the season of `results`, such as `2026/27`, for the tooltip. */
  season?: string | undefined
  /**
   * The most matches the line averages over: it starts at the first match, over fewer, and
   * goes on over this many. The default is 5, the number of results in the form above it.
   */
  window?: number
}

/**
 * A season of sc Heerenveen in bars: the form as letters above, a bar for each match (as high
 * as its points: `pointsPerWin` for a win and 1 for a draw, a small one for a loss, with empty
 * places for the matches still to come) and a smooth line through the average of the points per
 * match over the last matches, from the first one on. Under it is the key to the letters, with
 * a few words about the line after it, so everything the picture says is text too. A tooltip
 * follows the pointer along the line and gives the average at that match. The chart itself is
 * hidden from a screen reader, so give the same numbers in a `DataTable` next to it, with
 * `averagesOf` for the line, and for the dotted line of `previous` too.
 *
 * It puts together the parts that know nothing about football (`MarkRow`, `BarChart` and
 * `BarChart.Trend`); the letters, the points and the average of the last matches are here.
 */
export const FormChart = ({
  className,
  matches = 34,
  pointsPerWin = 3,
  previous,
  results,
  season,
  window: span = 5,
  ...props
}: FormChartProps) => {
  const places = Math.max(matches, previous?.results.length ?? 0)
  const played = results.slice(0, places)
  const line = averagesOf(played, span, pointsPerWin)
  const before = previous === undefined ? [] : averagesOf(previous.results, span, pointsPerWin)
  const latest = line.at(-1) ?? null
  const counted = Math.min(span, played.length)

  return (
    <div {...props} className={classNames('hf-form-chart hf-flow', className)}>
      <MarkRow
        className="hf-space-end-s"
        empty="Nog geen wedstrijden gespeeld."
        marks={formOf(played, 5)}
        title="Vorm"
      />
      <BarChart
        axis={{ title: 'Speelronde' }}
        bars={slots(played, places, pointsPerWin)}
        max={pointsPerWin}
        ticks={[0, 1, pointsPerWin]}
      >
        <BarChart.Trend
          compare={
            previous === undefined ? undefined : Array.from({ length: places }, (_, index) => before[index] ?? null)
          }
          labels={Array.from({ length: places }, (_, index) => {
            const value = line[index]
            const earlier = before[index]

            if (previous === undefined) return value === undefined ? null : formatAverage(value)

            if (value === undefined) {
              return earlier === undefined ? null : (
                <>
                  {previous.name}: <Strong>{formatAverage(earlier)}</Strong>
                </>
              )
            }

            return (
              <>
                {season ?? 'Nu'}: <Strong>{formatAverage(value)}</Strong>
                {earlier === undefined ? '' : `, ${previous.name}: ${formatAverage(earlier)}`}
              </>
            )
          })}
          values={Array.from({ length: places }, (_, index) => line[index] ?? null)}
        />
      </BarChart>
      <FormKey className="hf-form-chart-key hf-space-end-xs" pointsPerWin={pointsPerWin}>
        {latest === null ? (
          <>
            <b>Lijn</b> begint bij de eerste wedstrijd.
          </>
        ) : (
          <>
            <b>Lijn</b> gemiddeld aantal punten over {counted === 1 ? '1 wedstrijd' : `${counted} wedstrijden`}: nu{' '}
            {formatAverage(latest)}.
          </>
        )}
        {previous !== undefined && previous.results.length > 0 && (
          <>
            {' '}
            <b>Stippellijn</b> {previous.name}
            {previous.league === undefined ? '' : ` (${previous.league})`}.
          </>
        )}
      </FormKey>
    </div>
  )
}
