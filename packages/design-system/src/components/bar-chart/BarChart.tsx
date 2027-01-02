import {
  Children,
  cloneElement,
  type ComponentPropsWithoutRef,
  type CSSProperties,
  isValidElement,
  type ReactNode,
} from 'react'

import type { ChartTone } from '../chart/tones'

import { formatNumber } from '../../number'
import { monotonePath, type TrendCurve } from '../chart/trend'
import { classNames } from '../classNames'
import { axisLabels, axisLabelsFitFrom, axisLabelWidths, barLabelsFitFrom, sideNumbersRoom } from './axis'
import { type BarChartSlice, type BarChartSliceStep, barChartSliceSteps, drawnSlices, isRowOf } from './slices'
import { TrendPointer } from './TrendPointer'

export type BarChartAxis = {
  /**
   * The first place with a number, counted from 0, for a chart whose line goes under the ground
   * before it: there is no number under that stretch. That first number starts at its stroke
   * instead of being centred on it, so it stays clear of the line, and the others are counted
   * from it. The default is the first place. `labels` takes the place of it.
   */
  from?: number
  /**
   * The text of the number of a place, from the place counted from 0. The default is the
   * number counted from 1.
   */
  labelOf?: (slot: number) => BarChartAxisText
  /**
   * The numbers at the places the page picks, in place of the ones the chart picks itself
   * (the first place and every fifth). All of them show, also on a narrow chart, so give only
   * as many as fit, or mark them `optional`. `labelOf` is not used then.
   */
  labels?: readonly BarChartAxisLabel[]
  /** The caption under the numbers, such as `Speelronde`. */
  title?: string
}

/** A number under the ground at a place the page picks, with the text it shows. */
export type BarChartAxisLabel = {
  /**
   * Where the middle of the text sits, counted in places from the start side: 0.5 is the middle
   * of the first place, and 1 is the line between the first and the second.
   */
  at: number
  /**
   * The chart may leave this number out where it has no room for all of the optional ones: it
   * shows them all if they fit side by side, and if not every second, fourth or eighth and so
   * on, counted from the first. For short texts such as a year; give it to every number of the
   * axis, in the order of `at`.
   */
  optional?: boolean
  /** The text, or a short and a long one: an optional number fits by its long text. */
  text: BarChartAxisText
}

/**
 * The text under a place: one text for every width, or a short and a long one. The short one
 * shows on a narrow chart and the long one on a chart with room, the width at which the numbers
 * at the side show, such as `4+` and `4 of meer`.
 */
export type BarChartAxisText = string | { long: string; short: string }

/** One bar: how high it is, on the scale of the chart, and the tone that gives its colour. */
export type BarChartBar = {
  /**
   * Whether the bar is hatched: slanting stripes in the colour of the bar, with the face of the
   * card between them, in place of a solid bar. It has the same height, width and colour as a
   * plain bar, and a whole edge. It is for a number that is less certain than the others, such
   * as a season of which the squad is probably not complete. The default is a solid bar. The
   * pattern means nothing to a screen reader, and the chart is hidden from one: the page says
   * in words which numbers are less certain, and why, next to the chart.
   */
  hatched?: boolean
  /**
   * A short text above the bar, such as its number. It is part of the picture, so it is hidden
   * from a screen reader like the chart: give the numbers as text next to the chart as well.
   * Where the texts of a chart have no room side by side, none of them shows, so that text or
   * a table is also where a reader with large text finds them.
   */
  label?: string
  /**
   * The letter under the ground below a bar of a pair, such as `V` for the goals for and `T`
   * for those against, so the two bars can be told apart without colour. The letter and the
   * text above the bar then take the colour of the tone. It is part of the picture.
   */
  letter?: string
  /**
   * The tone that gives the colour of the bar. `plain` is the green of a bar that only counts
   * something, the same as the bars of a table and a list.
   */
  tone: 'plain' | ChartTone
  /**
   * The text of a tooltip at the bar, such as `<>2008/09: <Strong>63%</Strong></>`. With a
   * tooltip on a bar the chart gets the same pointer as a `BarChart.Trend` with `labels`: a
   * mouse or a pen over the chart shows the tooltip of the nearest bar with one, at its top,
   * and a finger with a tap. A bar of a pair has none. The chart stays hidden from a screen
   * reader, so give the same numbers as text.
   */
  tooltip?: ReactNode
  /** From 0 to `max`. Higher is clamped, lower is 0. */
  value: number
}

/**
 * Two bars on one place, side by side: the first on the start side, the second after it. They
 * stand on the same ground and have the same scale, so they can be compared.
 */
export type BarChartPair = readonly [BarChartBar, BarChartBar]

export type BarChartProps = BarChartCommonProps & BarChartScale

/**
 * The bars and where the scale starts. A bar must start at 0, or its height says something else
 * than its value, so only a chart without bars, a line alone, can start higher.
 */
export type BarChartScale =
  | {
      /**
       * The bars, one per place from the start side: a bar, or a pair of two that stand side by
       * side on the place, such as the goals for and against. `null` is a place that has no bar
       * yet: only the ground shows there. The number of places is the number of bars and pairs.
       */
      bars: readonly (BarChartBar | BarChartPair | null)[]
      min?: never
    }
  | {
      /** A `null` per place: a chart without bars, for a line alone. */
      bars: readonly null[]
      /**
       * The value at the ground of a chart without bars, such as 20 for ages from 21 to 25,
       * so a line that moves a little is not flat. The default is 0. With a `min` above 0 the
       * numbers at the side show on a chart of any width: give the value of `min` as the
       * lowest of the `ticks`, so the ground is not taken for 0.
       */
      min?: number
    }

export type BarChartTrendProps = {
  /**
   * A stretch of the line that is of another kind than the rest, one value per place on the
   * same scale, such as the seasons in another league: it is drawn dotted and in sand, and
   * joins the places before and after it, so the line goes down and up with it. `null` is a
   * place that is not part of it. A value below 0 goes under the ground, into the room of the
   * numbers under the chart: keep it shallow, and let `axis.from` start the numbers after it.
   * Give what it means as text next to the chart.
   */
  apart?: readonly (null | number)[]
  /**
   * A second line on the same places and scale, such as the same figure a season earlier: it is
   * drawn dotted and in sand, in the same way as the stretch that is `apart`, but it is a line
   * of its own that does not join `values`, and it goes under the line. `null` is a gap. The
   * tooltip also points at the places where only this line has a value; `labels` gives the text
   * of both lines. It is part of the picture, so give its numbers as text next to the chart.
   */
  compare?: readonly (null | number)[] | undefined
  /** `smooth` (the default) never goes past its values, `straight` has straight stretches. */
  curve?: TrendCurve
  /** Whether the line has an edge round it that parts it from the bars. The default is yes. */
  edge?: boolean
  /** Whether the last point has a dot. The default is yes. */
  endDot?: boolean
  /**
   * The text of the tooltip at each place, as long as `values`: `null` is a place without a
   * point. Without `labels` there is no tooltip. The page gives the text ready, such as "1,8",
   * because the chart knows nothing about what it shows. A part of it can be heavier, as
   * `<>Ronde 12: <Strong>plek 4</Strong></>`: the answer in a tooltip, the rest its context.
   * A tooltip is for a mouse, a pen and a finger; the chart stays hidden from a screen reader,
   * so give the same numbers as text.
   */
  labels?: readonly (null | ReactNode)[]
  /**
   * The scale of the values. The `BarChart` it sits in gives it. Only set it for a trend
   * outside a chart, where it is the largest value if you don't.
   */
  max?: number
  /** The value at the ground. The `BarChart` it sits in gives it. The default is 0. */
  min?: number
  /** One value per place, on the scale of the chart. `null` is a gap, where the line stops. */
  values: readonly (null | number)[]
}

type BarChartCommonProps = Omit<ComponentPropsWithoutRef<'div'>, 'children'> & {
  /**
   * The numbers under the ground: a chart of a place per match, say. `false` has none. Without
   * it the places are numbered from 1. Each number has a short stroke above it, that marks the
   * place it belongs to.
   */
  axis?: BarChartAxis | false
  /** Layers on the same chart, such as a `BarChart.Trend`. They sit right on the places. */
  children?: ReactNode
  /**
   * Dashed vertical lines across the plot, where something changes, such as a new coach. Each
   * is a number of places from the start side: 12 is the line between the twelfth and the
   * thirteenth place. A number outside the chart is left out. The lines are part of the
   * picture, so give what they mean as text next to the chart.
   */
  dividers?: readonly number[]
  /** The value of a full bar. It is the scale of the chart, and of a trend on it. */
  max: number
  /**
   * Stretches of the plot with a tint and a name, such as the periods of the head coaches: from
   * the ground up to a name zone above the plot, with a hairline at each change. A line over
   * the chart runs over them, and a stretch of it under the ground stays outside. The names
   * stand in rows of the zone, and the page says which: the chart measures no text. Without
   * slices the chart is as it was. Slices and names are part of the picture, so give what they
   * mean as text next to the chart. See `barChartSliceSteps` for the widths and the rows.
   */
  slices?: readonly BarChartSlice[]
  /**
   * Lines across the chart at these values, and on a chart with room the numbers at the side;
   * with a `min` above 0 the numbers show on any width. A line at the ground (0, or `min`) is
   * the ground, which is always there. Give only as many as fit under each other: at the
   * default height of 4rem that is three.
   */
  ticks?: readonly number[]
  /**
   * The text of a number at the side, from its value. The default writes it the Dutch way,
   * such as `5.000`; a page passes a function of its own for another text, such as a place.
   */
  tickText?: (value: number) => string
  /**
   * Pairs that stand close together, with only a sliver between two bars and between two
   * places, so the numbers above six pairs have room on a phone. The texts above the bars then
   * show from a chart of 15rem, whatever the chart would pick: give it only where they are at
   * most three characters and there are at most six places.
   */
  tight?: boolean
  /**
   * What a bar of value 0 looks like: `stub` (the default) is a small bar on the ground, so it
   * can be told from a place with no bar; `none` shows nothing.
   */
  zero?: 'none' | 'stub'
}

/** The width of a tight chart, in rem, from which the texts above its bars show. */
const tightBarLabelsFrom = 15

const barChartSliceStepList = Object.keys(barChartSliceSteps) as BarChartSliceStep[]

const isPair = (slot: BarChartBar | BarChartPair | null): slot is BarChartPair => Array.isArray(slot)

/** The text of a number under the ground at its longest, which is what must fit. */
const longTextOf = (text: BarChartAxisText) => (typeof text === 'string' ? text : text.long)

const acrossOf = (at: number, slots: number) => Math.round((at / slots) * 10000) / 100

const percentOf = (value: number, max: number) => Math.round(Math.min(1, Math.max(0, value / max)) * 10000) / 100

/** As `percentOf`, but a value below 0 stays below: a place of the line under the ground. */
const underPercentOf = (value: number, max: number) => Math.round(Math.min(1, value / max) * 10000) / 100

/**
 * A line over a `BarChart`, through one value per place. The drawing has the places as its
 * width and the scale of the chart as its height, and stretches over the chart, with a stroke
 * that keeps its width in pixels. There is no line before its first point. With `labels`, a
 * tooltip follows the pointer along the line (see `TrendPointer`).
 */
const Trend = ({
  apart,
  compare,
  curve = 'smooth',
  edge = true,
  endDot = true,
  labels,
  max,
  min = 0,
  values: given,
}: BarChartTrendProps) => {
  // All values are drawn from the ground up, so `min` is taken off every one of them.
  const fromGround = (list: readonly (null | number)[]) => list.map((value) => (value === null ? null : value - min))
  const values = fromGround(given)
  const scale =
    max === undefined
      ? Math.max(
          1,
          ...values.map((value) => value ?? 0),
          ...fromGround(apart ?? []).map((value) => value ?? 0),
          ...fromGround(compare ?? []).map((value) => value ?? 0),
        )
      : max - min
  const apartValues = apart && fromGround(apart)
  const compareValues = compare && fromGround(compare)
  const path = monotonePath(values, scale, curve)
  const comparePath = compareValues ? monotonePath(compareValues, scale, curve) : ''
  // The dotted stretch joins the places on both sides of it, so the line does not break.
  const apartPath = monotonePath(
    values.map((value, index) => {
      const own = apartValues?.[index] ?? null

      return own !== null ||
        (value !== null && ((apartValues?.[index - 1] ?? null) !== null || (apartValues?.[index + 1] ?? null) !== null))
        ? (own ?? value)
        : null
    }),
    scale,
    curve,
    { underGround: true },
  )
  // How far that stretch goes under the ground, as a share of the height of the chart.
  const under = Math.max(0, ...(apartValues ?? []).map((value) => -underPercentOf(value ?? 0, scale)))
  const last = values.findLastIndex((value) => value !== null)
  const lastValue = values[last] ?? null
  // A value between two gaps has no line, so it gets a dot of its own.
  const lone = values.flatMap((value, index) =>
    value !== null &&
    [values[index - 1], values[index + 1], apartValues?.[index - 1], apartValues?.[index + 1]].every(
      (next) => (next ?? null) === null,
    ) &&
    index !== last
      ? [index]
      : [],
  )
  const dotStyle = (index: number, value: number) =>
    ({
      '--hf-bar-chart-across': Math.round(((index + 0.5) / values.length) * 10000) / 100,
      '--hf-bar-chart-at': percentOf(value, scale),
    }) as CSSProperties
  const points = labels
    ? values.map((value, index) => {
        const other = apartValues?.[index] ?? null
        const own = value ?? other ?? compareValues?.[index] ?? null
        const label = labels[index]

        return own === null || label === null || label === undefined || label === false
          ? null
          : {
              across: acrossOf(index + 0.5, values.length),
              at: (value === null && other !== null ? underPercentOf : percentOf)(own, scale),
              label,
            }
      })
    : null

  return (
    <>
      <svg
        aria-hidden="true"
        className="hf-bar-chart-trend"
        focusable="false"
        preserveAspectRatio="none"
        viewBox={`0 0 ${Math.max(1, values.length)} 100`}
      >
        {edge && comparePath !== '' && <path className="hf-bar-chart-trend-edge" d={comparePath} />}
        {comparePath !== '' && <path className="hf-bar-chart-trend-apart" d={comparePath} />}
        {edge && <path className="hf-bar-chart-trend-edge" d={path} />}
        {edge && apartPath !== '' && <path className="hf-bar-chart-trend-edge" d={apartPath} />}
        <path className="hf-bar-chart-trend-line" d={path} />
        {apartPath !== '' && <path className="hf-bar-chart-trend-apart" d={apartPath} />}
      </svg>
      {endDot && lastValue !== null && (
        <span
          className="hf-bar-chart-trend-dot"
          style={
            {
              '--hf-bar-chart-across': Math.round(((last + 0.5) / values.length) * 10000) / 100,
              '--hf-bar-chart-at': percentOf(lastValue, scale),
            } as CSSProperties
          }
        />
      )}
      {lone.map((index) => (
        <span className="hf-bar-chart-trend-dot" key={`lone-${index}`} style={dotStyle(index, values[index] ?? 0)} />
      ))}
      {points && <TrendPointer points={points} under={under} />}
    </>
  )
}

// The name in React's developer tools and in the code examples in Storybook.
Trend.displayName = 'BarChart.Trend'

/** The short and the long text of a number under the ground, of which the chart shows one. */
const textOf = (text: BarChartAxisText) =>
  typeof text === 'string' ? (
    text
  ) : (
    <>
      <span className="hf-bar-chart-text-short">{text.short}</span>
      <span className="hf-bar-chart-text-long">{text.long}</span>
    </>
  )

/**
 * The numbers the chart picks itself, from the first place: the first and every tenth on a
 * narrow chart, and every fifth as well on a chart with room (see `axisLabels`). Where they
 * have no room side by side, the chart shows fewer: every second of the first and every tenth,
 * and so on, and every fifth only from the width at which they all have room.
 */
function defaultNumbers(slots: number, from: number, labelOf: (slot: number) => BarChartAxisText, taken: number) {
  const all = axisLabels(slots, from).map(({ narrow, slot }) => ({
    at: slot + 0.5,
    narrow,
    start: from > 0 && slot === from,
    text: labelOf(slot),
  }))
  const room = (label: (typeof all)[number]) => ({ at: label.at, start: label.start, text: longTextOf(label.text) })
  const narrow = all.filter((label) => label.narrow)
  const narrowWidths = axisLabelWidths(narrow.map(room), slots, taken)
  const fifthFrom = axisLabelsFitFrom(all.map(room), slots, 24, taken)

  return all.flatMap((label) => {
    const width = label.narrow ? narrowWidths[narrow.indexOf(label)] : fifthFrom

    return width === null || width === undefined
      ? []
      : [{ at: label.at, edge: undefined, start: label.start, text: label.text, width }]
  })
}

/** One bar of a place, or nothing for a value of 0 when the chart shows no stub. */
const drawBar = (bar: BarChartBar, max: number, zero: 'none' | 'stub', className?: string) =>
  (bar.value > 0 || zero === 'stub') && (
    <span
      className={classNames(
        'hf-bar-chart-bar',
        `hf-chart-tone-${bar.tone}`,
        bar.value <= 0 && 'hf-bar-chart-stub',
        bar.hatched === true && 'hf-bar-chart-bar-hatched',
        bar.letter !== undefined && 'hf-bar-chart-bar-lettered',
        className,
      )}
      style={{ '--hf-bar-chart-share': percentOf(bar.value, max) } as CSSProperties}
    >
      {bar.label === undefined ? null : (
        <span className={classNames('hf-bar-chart-bar-label', bar.letter !== undefined && 'hf-chart-tone-text')}>
          {bar.label}
        </span>
      )}
      {bar.letter === undefined ? null : (
        <span className="hf-bar-chart-bar-letter hf-chart-tone-text">{bar.letter}</span>
      )}
    </span>
  )

/**
 * A row of bars, one per place, with the ground under them and, if you ask, lines across and
 * numbers under the places. Every place has the same room, from the start side, also a place
 * with no bar yet, so the chart shows the whole stretch it will fill. A bar is as high as its
 * value is a share of `max`, in the colour of its tone.
 *
 * The parts know nothing about what a chart is about: `max`, the tones and the numbers are the
 * page's. The chart is a picture of numbers that the page should give as text as well, so it is
 * hidden from a screen reader (`aria-hidden`). bar-chart.css gives the
 * look; the sizes follow the width of the place the chart sits in.
 */
export const BarChart = ({
  axis = {},
  bars,
  children,
  className,
  dividers = [],
  max,
  min = 0,
  slices = [],
  style,
  ticks = [],
  tickText = formatNumber,
  tight = false,
  zero = 'stub',
  ...props
}: BarChartProps) => {
  const places: readonly (BarChartBar | BarChartPair | null)[] = bars
  const slots = places.length
  // The types keep a `min` off a chart with bars; this keeps it off one without types.
  const floor = places.every((place) => place === null) ? min : 0
  // Where a value sits between the ground and the top, in percent.
  const heightOf = (value: number) => percentOf(value - floor, max - floor)
  const labelOf = (axis ? axis.labelOf : undefined) ?? ((slot: number) => String(slot + 1))
  const from = (axis ? axis.from : undefined) ?? 0
  // The numbers under the ground: the ones the page picks, or every fifth place by default.
  const optional = axis ? (axis.labels?.filter((label) => label.optional) ?? []) : []
  const optionalWidths = axisLabelWidths(
    optional.map((label, index) => ({
      at: label.at,
      ...(index === 0 ? { edge: 'first' as const } : index === optional.length - 1 ? { edge: 'last' as const } : {}),
      text: longTextOf(label.text),
    })),
    slots,
    floor > 0 ? sideNumbersRoom : 0,
  )
  const numbers = axis
    ? (axis.labels?.flatMap((label) => {
        // The width of the chart from which it shows: an optional number may have none.
        const width = label.optional ? optionalWidths[optional.indexOf(label)] : 0

        // The outer two of the optional numbers stick out less far past the ends of the plot.
        const edge = !label.optional
          ? undefined
          : label === optional[0]
            ? 'first'
            : label === optional.at(-1)
              ? 'last'
              : undefined

        return width === null || width === undefined
          ? []
          : [{ at: label.at, edge, start: false, text: label.text, width }]
      }) ?? defaultNumbers(slots, from, labelOf, floor > 0 ? sideNumbersRoom : 0))
    : []
  const drawn = drawnSlices(slices, slots)
  // The tooltips of the bars, at the top of each bar that has one.
  const barPoints = places.some((slot) => slot !== null && !isPair(slot) && slot.tooltip !== undefined)
    ? places.map((slot, index) =>
        slot === null || isPair(slot) || slot.tooltip === undefined
          ? null
          : { across: acrossOf(index + 0.5, slots), at: heightOf(slot.value), label: slot.tooltip },
      )
    : null
  // The texts above the bars show from the width of the chart at which they have room.
  const barLabels = places.flatMap((slot) => (isPair(slot) ? slot : [slot]).flatMap((bar) => bar?.label ?? []))
  const barLabelsFrom =
    barLabels.length === 0
      ? 0
      : tight
        ? tightBarLabelsFrom
        : barLabelsFitFrom(barLabels, slots, places.some(isPair) ? 'pair' : 'single')
  const layers = Children.map(children, (child) =>
    isValidElement<BarChartTrendProps>(child) && child.type === Trend
      ? cloneElement(child, { max, min: floor })
      : child,
  )

  return (
    <div
      {...props}
      aria-hidden="true"
      className={classNames(
        'hf-bar-chart',
        barLabels.length > 0 && 'hf-bar-chart-labelled',
        barLabelsFrom === null
          ? 'hf-bar-chart-labels-none'
          : barLabelsFrom > 0 && `hf-bar-chart-labels-from-${barLabelsFrom}`,
        drawn.length > 0 && 'hf-bar-chart-sliced',
        floor > 0 && 'hf-bar-chart-raised',
        tight && 'hf-bar-chart-tight',
        places.some(isPair) && 'hf-bar-chart-paired',
        places.some((slot) => (isPair(slot) ? slot : [slot]).some((bar) => bar?.letter !== undefined)) &&
          'hf-bar-chart-lettered',
        className,
      )}
      style={{ ...style, '--hf-bar-chart-slots': slots } as CSSProperties}
    >
      <div className="hf-bar-chart-frame">
        <div className="hf-meta hf-bar-chart-scale">
          {ticks.map((tick) => (
            <span
              className="hf-bar-chart-scale-number"
              key={tick}
              style={{ '--hf-bar-chart-at': heightOf(tick) } as CSSProperties}
            >
              {tickText(tick)}
            </span>
          ))}
        </div>
        <div className="hf-bar-chart-plot">
          {drawn.length > 0 && (
            <div className="hf-bar-chart-slices">
              {drawn.map((slice) => (
                <span
                  className={classNames(
                    'hf-bar-chart-slice',
                    slices[slice.index]?.apart === true
                      ? 'hf-bar-chart-slice-apart'
                      : slice.tint === 0
                        ? 'hf-bar-chart-slice-even'
                        : 'hf-bar-chart-slice-odd',
                    slice.from <= 0 && 'hf-bar-chart-slice-first',
                  )}
                  key={slice.index}
                  style={{ '--hf-bar-chart-from': slice.from, '--hf-bar-chart-to': slice.to } as CSSProperties}
                />
              ))}
            </div>
          )}
          {ticks
            .filter((tick) => tick > floor)
            .map((tick) => (
              <span
                className="hf-bar-chart-guide"
                key={tick}
                style={{ '--hf-bar-chart-at': heightOf(tick) } as CSSProperties}
              />
            ))}
          {dividers
            .filter((divider) => divider > 0 && divider < slots)
            .map((divider) => (
              <span
                className="hf-bar-chart-divider"
                key={divider}
                style={{ '--hf-bar-chart-across': acrossOf(divider, slots) } as CSSProperties}
              />
            ))}
          <div className="hf-bar-chart-bars">
            {places.map((slot, index) => (
              // The places never change order, so the number of the place is its key.
              <div className={classNames('hf-bar-chart-slot', isPair(slot) && 'hf-bar-chart-slot-pair')} key={index}>
                {isPair(slot) ? (
                  <>
                    {drawBar(slot[0], max, zero)}
                    {drawBar(slot[1], max, zero, 'hf-bar-chart-bar-second')}
                  </>
                ) : (
                  slot && drawBar(slot, max, zero)
                )}
              </div>
            ))}
          </div>
          {layers}
          {barPoints && <TrendPointer points={barPoints} />}
          {drawn.length > 0 && (
            <div className="hf-bar-chart-names">
              {drawn.map((slice) => {
                const own = slices[slice.index]
                const places = barChartSliceStepList.map((step) => {
                  const place = own?.places[step] ?? null

                  return { place: isRowOf(step, place) ? place : null, step }
                })

                return own === undefined || places.every(({ place }) => place === null) ? null : (
                  <span
                    className={classNames(
                      'hf-bar-chart-name',
                      own.apart === true && 'hf-bar-chart-name-apart',
                      ...places.flatMap(({ place, step }) => [
                        place === null && `hf-bar-chart-name-off-${step}`,
                        place?.end === true && `hf-bar-chart-name-end-${step}`,
                      ]),
                    )}
                    key={slice.index}
                    style={
                      {
                        '--hf-bar-chart-from': slice.from,
                        ...Object.fromEntries(
                          places.map(({ place, step }) => [`--hf-bar-chart-row-${step}`, place?.row ?? 0]),
                        ),
                      } as CSSProperties
                    }
                  >
                    {own.name}
                  </span>
                )
              })}
            </div>
          )}
        </div>
        {axis && (
          <div className="hf-meta hf-bar-chart-axis">
            <div className="hf-bar-chart-numbers">
              {numbers.map((number) => (
                <span
                  className={classNames(
                    'hf-bar-chart-number',
                    number.start && 'hf-bar-chart-number-start',
                    number.width > 0 && `hf-bar-chart-number-from-${number.width}`,
                    number.edge && `hf-bar-chart-number-${number.edge}`,
                  )}
                  key={number.at}
                  style={{ '--hf-bar-chart-across': acrossOf(number.at, slots) } as CSSProperties}
                >
                  {textOf(number.text)}
                </span>
              ))}
            </div>
            {axis.title && <span className="hf-bar-chart-title">{axis.title}</span>}
          </div>
        )}
      </div>
    </div>
  )
}

export type BarChartSwatchProps = Omit<ComponentPropsWithoutRef<'span'>, 'children'> & {
  /**
   * The word of the key, which takes the colour of the tone, as in a legend. It only has a use
   * with a `letter`; a table header gives its own word.
   */
  children?: ReactNode
  /** The letter in the square, the same as under the bar. */
  letter?: string
  /** The tone of the bar the swatch is the key of. */
  tone: BarChartBar['tone']
}

/**
 * A small square in the colour of a bar, for a legend and for the header of the column of a
 * table that is the key of the chart. It is given the `tone` of its bar, so it has exactly the
 * colour of the bar. With a `letter` the square has the full colour and the letter in it, and
 * the word (`children`) takes the colour of the tone. The square is a decoration: the word
 * says the same.
 */
const Swatch = ({ children, className, letter, tone, ...props }: BarChartSwatchProps) => {
  const square = (
    <span
      {...props}
      aria-hidden="true"
      className={classNames(
        'hf-bar-chart-swatch',
        letter !== undefined && 'hf-bar-chart-swatch-lettered',
        `hf-chart-tone-${tone}`,
        className,
      )}
    >
      {letter}
    </span>
  )

  return children === undefined ? (
    square
  ) : (
    <span className={classNames('hf-bar-chart-key', `hf-chart-tone-${tone}`, 'hf-chart-tone-text')}>
      {square}
      {children}
    </span>
  )
}

// The name in React's developer tools and in the code examples in Storybook.
Swatch.displayName = 'BarChart.Swatch'

export type BarChartWithTableProps = ComponentPropsWithoutRef<'div'>

/**
 * A chart with the table that gives its numbers, and the legend and the sentence that go with
 * it. It takes four children, in the order of reading: the `BarChart`, the legend, the sentence
 * and the table. They stand as that where the place is narrow. Where the place has room, the
 * chart and the legend stand at the start, the table at the end, and the sentence under both.
 * bar-chart.css gives the look.
 */
const WithTable = ({ children, className, ...props }: BarChartWithTableProps) => (
  <div {...props} className={classNames('hf-bar-chart-with-table', className)}>
    <div className="hf-bar-chart-with-table-body">{children}</div>
  </div>
)

// The name in React's developer tools and in the code examples in Storybook.
WithTable.displayName = 'BarChart.WithTable'

export type BarChartByWidthProps = Omit<ComponentPropsWithoutRef<'div'>, 'children'> & {
  children?: never
  /** What shows where the place is narrower than 36rem, such as a chart of the last week. */
  narrow: ReactNode
  /** What shows from 36rem, such as the same chart with more places. */
  wide: ReactNode
}

/**
 * Two versions of a chart, of which the width of the place picks one, for a chart that shows
 * fewer places where it is narrow. Each can have a sentence of its own with it. The one that is
 * not shown is not there for a screen reader either. bar-chart.css gives the width.
 */
const ByWidth = ({ className, narrow, wide, ...props }: BarChartByWidthProps) => (
  <div {...props} className={classNames('hf-bar-chart-by-width', className)}>
    <div className="hf-bar-chart-by-width-narrow">{narrow}</div>
    <div className="hf-bar-chart-by-width-wide">{wide}</div>
  </div>
)

// The name in React's developer tools and in the code examples in Storybook.
ByWidth.displayName = 'BarChart.ByWidth'

BarChart.ByWidth = ByWidth
BarChart.Swatch = Swatch
BarChart.Trend = Trend
BarChart.WithTable = WithTable
