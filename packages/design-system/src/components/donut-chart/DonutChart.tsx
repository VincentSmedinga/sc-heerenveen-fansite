import { Children, cloneElement, type ComponentPropsWithoutRef, type CSSProperties, isValidElement } from 'react'

import type { ChartTone } from '../chart/tones'

import { formatNumber } from '../../number'
import { textWidth } from '../chart/text-width'
import { classNames } from '../classNames'
import {
  bare,
  drawing,
  labelDistance,
  labelGap,
  labelledSlices,
  pointAt,
  ring,
  scalesOf,
  slicePath,
  slicesOf,
  spreadAngles,
} from './geometry'

/** The tones a donut chart can have: a positive one and a negative one. */
export const donutChartTones = ['positive', 'negative'] as const

export type DonutChartProps = Omit<ComponentPropsWithoutRef<'div'>, 'children'> & {
  /**
   * The text in the hole instead of the total, such as `45–31` for the goals we scored and
   * conceded. It is hidden from a screen reader with the rest of the chart.
   */
  centre?: string
  /** A donut chart has no children: everything it shows comes from the props below. */
  children?: never
  /**
   * Whether the value of every slice stands as text round the ring, which is the default. With
   * more than 18 slices with a value the ring always stands on its own. Without the values
   * the ring is a smaller drawing. The page gives the names and the numbers in a table that
   * tells the slices apart, as the swatches of `DonutChart.Swatch` do.
   */
  labels?: boolean
  /**
   * Says the slices go from the best to the worst, such as the scores of a season from the
   * biggest win to the biggest loss. The strength of the colour then grows towards both ends:
   * the first slice is the strongest green and the last the strongest red, and the range is
   * wider, going past the full colour towards the colour of the text, so the extremes stand
   * out. `DonutChart.Swatch` takes it too.
   */
  ranked?: boolean
  /**
   * `small` is a smaller ring, with a smaller text in the hole, to stand beside a larger chart
   * in a `DonutChart.Group`, such as the goals beside the scores. Its title is a label, in the
   * smaller size and the subtler colour of the text round a ring.
   */
  size?: 'small'
  /** The slices in the order they go round, clockwise from the top. */
  slices: readonly DonutChartSlice[]
  /** The title above the ring, such as `Aanmeldingen`. Without it the ring has no title. */
  title?: string
  /**
   * What the colour says: `positive` is the green of a good result, `negative` the red of a bad
   * one, as in the results of a match. The page decides which of its numbers is which. A slice
   * with a `tone` of its own keeps it, so a chart can have all three; without this prop every
   * slice needs one.
   */
  tone?: DonutChartTone
}

export type DonutChartSlice = {
  /** The name of the slice as plain text, such as `31–45`, for the table next to the chart. */
  label: string
  /**
   * The colour of this slice alone: the green of a win (`positive`), the grey of a draw
   * (`neutral`) or the red of a loss (`negative`). It wins over the `tone` of the chart.
   */
  tone?: ChartTone
  /** The size of the slice. A value of zero has no slice. */
  value: number
}

export type DonutChartTone = (typeof donutChartTones)[number]

/**
 * The lightest strength of a colour, in percent. It still reaches 3:1 on the surface. The grey
 * of a draw needs 80% in dark; in light donut-chart.css gives a slice of a draw all of it.
 */
const weakest = { negative: 70, neutral: 80, positive: 70 } as const

/**
 * How far past the full colour the strongest slice goes in a ranked ring, in percent of the
 * colour of the text mixed in. The colour of the text is dark on a light surface and light on a
 * dark one, so it adds contrast on both.
 */
const deepest = 35

export type Strength = {
  /** The percent of the colour of the text mixed into the slice, above the full colour. */
  deepen: number
  /** The percent of the colour of the tone the slice takes, from the weakest to the full. */
  strength: number
}

/**
 * The strength of the colour of each slice: the slices of one tone go from the weakest strength
 * of the tone to the full colour in the order they are given, so slices of one colour can be
 * told apart. In a `ranked` ring the range is wider, because it goes on past the full colour,
 * and the `positive` slices run the other way, from the strongest to the weakest, so the first
 * and the last slice are the strongest. `DonutChart.Swatch` uses it too, so the two always
 * agree.
 */
export const strengthsOf = (tones: readonly ChartTone[], ranked = false): Strength[] =>
  tones.map((tone, index) => {
    const same = tones.map((other, place) => (other === tone ? place : -1)).filter((place) => place >= 0)
    const place = same.indexOf(index)
    const rank = ranked && tone === 'positive' ? same.length - 1 - place : place
    const top = ranked ? 100 + deepest : 100
    const value = Math.round(weakest[tone] + ((top - weakest[tone]) * rank) / Math.max(1, same.length - 1))

    return { deepen: Math.max(0, value - 100), strength: Math.min(100, value) }
  })

/** The custom properties that give a slice or a swatch its strength. */
const strengthStyle = ({ deepen, strength }: Strength) =>
  ({
    '--hf-donut-strength': `${strength}%`,
    ...(deepen > 0 && { '--hf-donut-deepen': `${deepen}%` }),
  }) as CSSProperties

/** The tone of every slice: its own, or the one of the chart. */
const tonesOf = (slices: readonly DonutChartSlice[], tone: DonutChartTone | undefined): ChartTone[] =>
  slices.map((slice) => slice.tone ?? tone ?? 'neutral')

/**
 * The widths of the ring in rem from which its values show, for the values of each length: a
 * value may stick out 0.5rem past the drawing, half the gap between two rings, and the one at
 * the top may come no closer to the title than the gap under it. donut-chart.css has a
 * container query for each, with the same widths; a ring that is narrower stands without its
 * values.
 */
const valuesFrom = [
  { from: 6.5, name: 'short' },
  { from: 9.5, name: 'medium' },
  { from: 16, name: 'long' },
] as const

/** The size of the values round the ring in rem: the size of meta text. */
const valueSize = 0.875

/**
 * The width of the text in the hole in em, on one line and broken after its dash, such as
 * `128–` of `128–103`: where the hole is narrow the text breaks there. The widths count the
 * letter spacing a reader may set; donut-chart.css puts the text under the ring where the
 * hole is too narrow for it.
 */
function totalWidthsOf(text: string) {
  const parts = text.split(/(?<=[–-])/)

  return {
    '--hf-donut-total-break': Math.round(Math.max(...parts.map((part) => textWidth(part))) * 1000) / 1000,
    '--hf-donut-total-width': Math.round(textWidth(text) * 1000) / 1000,
  } as CSSProperties
}

/**
 * The class that says from which width of the ring its values show, from the widest of them.
 * The drawing has an eighth of its width round the ring for them. They stand there at the
 * size of the page, so they count without the letter spacing a reader may set: with it they
 * stick out a little further, still clear of the text round the ring.
 */
function valuesClassOf(values: readonly string[]) {
  const widest = Math.max(0, ...values.map((value) => textWidth(value, 0) * valueSize))
  const needed = 8 * Math.max(widest - 0.5, 1.05 - 0.25)
  const step = valuesFrom.find(({ from }) => from >= needed)

  return `hf-donut-chart-values-${step?.name ?? 'none'}`
}

/**
 * A donut chart: a ring of slices, each as wide as its share of the total, with the total in
 * the hole. Every slice with a value has its value as quiet text beside it, up to 18 slices;
 * the names stand in the table next to the chart. The slices go from the weakest to the full
 * strength of the colour, in the order they are given (in light every slice of a draw is full),
 * and a light outline keeps each one apart from the next.
 *
 * The chart is a picture of numbers that a table should give as well, so it is hidden from a
 * screen reader (`aria-hidden`); give the same numbers in a `DataTable` next to it.
 * donut-chart.css gives the look. Several charts go in a `DonutChart.Group`.
 */
export const DonutChart = ({
  centre,
  className,
  labels = true,
  ranked = false,
  size,
  slices,
  title,
  tone,
  ...props
}: DonutChartProps) => {
  const total = slices.reduce((sum, slice) => sum + Math.max(0, slice.value), 0)
  const drawn = slicesOf(slices.map((slice) => slice.value))
  const tones = tonesOf(slices, tone)
  const strengths = strengthsOf(tones, ranked)
  const valued = labels && drawn.length <= labelledSlices
  const angles = spreadAngles(
    drawn.map((slice) => slice.middle),
    labelGap(drawn.length),
  )
  const centreText = centre ?? formatNumber(total)

  return (
    <div
      {...props}
      aria-hidden="true"
      className={classNames(
        'hf-donut-chart',
        tone === undefined ? undefined : `hf-donut-chart-${tone}`,
        valued ? undefined : 'hf-donut-chart-bare',
        size === undefined ? undefined : `hf-donut-chart-${size}`,
        valued ? valuesClassOf(drawn.map((slice) => formatNumber(slice.value))) : undefined,
        className,
      )}
    >
      {title === undefined ? null : <p className="hf-meta hf-donut-chart-title">{title}</p>}
      <div className="hf-donut-chart-plot">
        <div className="hf-donut-chart-ring">
          <svg
            className="hf-donut-chart-drawing"
            focusable="false"
            viewBox={
              valued ? `0 0 ${drawing.width} ${drawing.height}` : `${bare.x} ${bare.y} ${bare.size} ${bare.size}`
            }
          >
            {total === 0 && (
              <path className="hf-donut-chart-track" d={slicePath({ end: 360, start: 0 })} fillRule="evenodd" />
            )}
            {drawn.map((slice) => (
              <path
                className={classNames(
                  'hf-donut-chart-slice',
                  slices[slice.index]!.tone === undefined ? undefined : `hf-donut-chart-slice-${tones[slice.index]}`,
                )}
                d={slicePath(slice)}
                fillRule="evenodd"
                key={slice.index}
                style={strengthStyle(strengths[slice.index]!)}
              />
            ))}
            {valued &&
              drawn.map((slice, position) => {
                const from = pointAt(slice.middle, ring.outer + 1)
                const to = pointAt(angles[position]!, ring.outer + labelDistance - 2)

                return (
                  <line
                    className="hf-donut-chart-leader"
                    key={slice.index}
                    x1={from.x}
                    x2={to.x}
                    y1={from.y}
                    y2={to.y}
                  />
                )
              })}
          </svg>
          {valued &&
            drawn.map((slice, position) => {
              const angle = angles[position]!
              const anchor = pointAt(angle, ring.outer + labelDistance)
              const radians = (angle * Math.PI) / 180

              return (
                <span
                  className="hf-donut-chart-label"
                  key={slice.index}
                  style={
                    {
                      '--hf-donut-cos': Math.round(Math.cos(radians) * 1000) / 1000,
                      '--hf-donut-sin': Math.round(Math.sin(radians) * 1000) / 1000,
                      insetBlockStart: `${Math.round((anchor.y / drawing.height) * 10000) / 100}%`,
                      insetInlineStart: `${Math.round((anchor.x / drawing.width) * 10000) / 100}%`,
                    } as CSSProperties
                  }
                >
                  <span className="hf-meta hf-donut-chart-value">{formatNumber(slice.value)}</span>
                </span>
              )
            })}
        </div>
        <span className="hf-donut-chart-total" style={totalWidthsOf(centreText)}>
          {centreText}
        </span>
      </div>
    </div>
  )
}

/**
 * A small square in the colour and the strength of a slice, for the row of a table that is the
 * key of the chart. It is given the same `slices` as the chart and the `index` of its slice, so
 * it has exactly the colour of the slice. It is a decoration: the row says the same in words.
 */
const Swatch = ({
  className,
  index,
  ranked = false,
  slices,
  tone,
  ...props
}: Omit<ComponentPropsWithoutRef<'span'>, 'children'> & {
  children?: never
  /** The place of the slice in `slices`. */
  index: number
  /** The same as `ranked` of the chart. */
  ranked?: boolean
  /** The slices of the chart, with the same tones as the chart has. */
  slices: readonly DonutChartSlice[]
  /** The tone of the chart, when its slices have none of their own. */
  tone?: DonutChartTone
}) => {
  const tones = tonesOf(slices, tone)

  return (
    <span
      {...props}
      aria-hidden="true"
      className={classNames('hf-donut-chart-swatch', `hf-donut-chart-slice-${tones[index]}`, className)}
      style={strengthStyle(strengthsOf(tones, ranked)[index]!)}
    />
  )
}

// The name in React's developer tools and in the code examples in Storybook.
Swatch.displayName = 'DonutChart.Swatch'

/** The total of a chart: the sum of its slices; a value of zero or less adds nothing. */
const totalOf = (slices: readonly DonutChartSlice[]) => slices.reduce((sum, slice) => sum + Math.max(0, slice.value), 0)

export type DonutChartGroupProps = ComponentPropsWithoutRef<'div'> & {
  /**
   * Makes each ring as large as its total, so charts of two or more totals can be compared at a
   * glance: the ring of the largest total is the largest, and the area of the others follows
   * their total, down to a ring that is still large enough to read. The group works the sizes
   * out from the slices of its charts, so a page gives nothing more. The centres of the rings
   * are on one line and the titles stand on one line above them. Choose it for charts that
   * count the same thing, such as the goals for and against; leave it out for charts of
   * numbers that cannot be compared, such as scores and goals, which is a group with a small
   * chart.
   */
  scaled?: boolean
  /**
   * Two charts stay side by side at every width, also on a phone, each in half of the width.
   * Choose it for two rings that are read against each other, with few values round them.
   */
  sideBySide?: boolean
}

/**
 * Charts next to each other when there is room, and under each other when there is not: a
 * phone shows them under each other. It only works around DonutChart elements, so it is written
 * as DonutChart.Group.
 */
const Group = ({ children, className, scaled = false, sideBySide = false, ...props }: DonutChartGroupProps) => {
  const charts = Children.toArray(children)
  const scales = scaled
    ? scalesOf(charts.map((chart) => (isValidElement<DonutChartProps>(chart) ? totalOf(chart.props.slices) : 0)))
    : []

  return (
    <div
      {...props}
      className={classNames(
        'hf-donut-chart-group',
        scaled && 'hf-donut-chart-group-scaled',
        sideBySide && 'hf-donut-chart-group-side-by-side',
        className,
      )}
    >
      {scaled
        ? charts.map((chart, index) =>
            isValidElement<DonutChartProps>(chart)
              ? cloneElement(chart, {
                  style: { ...chart.props.style, '--hf-donut-scale': scales[index] } as CSSProperties,
                })
              : chart,
          )
        : children}
    </div>
  )
}

// The name in React's developer tools and in the code examples in Storybook.
Group.displayName = 'DonutChart.Group'

export type DonutChartTableProps = ComponentPropsWithoutRef<'div'>

export type DonutChartWithTablesProps = ComponentPropsWithoutRef<'div'>

/**
 * Charts and the tables that give their numbers, the charts first. It takes one of two pairs: a
 * `DonutChart` and a `DataTable.Group`, or a `DonutChart.Group` of two rings and one
 * `DataTable` in a `DonutChart.Table`. They stand side by side where the place they are in has
 * room for both, such as in a card in the main column of a wide screen, and under each other
 * where it has not: a single ring needs room for three tables on one line beside it. The order
 * in the source stays the order of reading. donut-chart.css gives the look.
 */
const WithTables = ({ className, ...props }: DonutChartWithTablesProps) => (
  <div {...props} className={classNames('hf-donut-chart-with-tables', className)} />
)

// The name in React's developer tools and in the code examples in Storybook.
WithTables.displayName = 'DonutChart.WithTables'

/**
 * The one table beside the rings of a `DonutChart.Group` in a `DonutChart.WithTables`. It keeps
 * the table and its legend in one block, with the space between them that a card has.
 */
const Table = ({ className, ...props }: DonutChartTableProps) => (
  <div {...props} className={classNames('hf-donut-chart-table', 'hf-flow', className)} />
)

// The name in React's developer tools and in the code examples in Storybook.
Table.displayName = 'DonutChart.Table'

DonutChart.Group = Group
DonutChart.Swatch = Swatch
DonutChart.Table = Table
DonutChart.WithTables = WithTables
