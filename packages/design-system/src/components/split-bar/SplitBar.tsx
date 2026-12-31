import type { ComponentPropsWithoutRef, CSSProperties } from 'react'

import { formatNumber } from '../../number'
import { chartTones } from '../chart/tones'
import { classNames } from '../classNames'

/**
 * The tones a part of the bar can have: the tones of a chart (a win, a draw and a loss), and
 * the four parts of how a player played his matches, from the most playing time to the least:
 * the whole match, substituted, came on, and sent off in red. `ours` and
 * `theirs` are the two clubs of a match, sc Heerenveen always blue and the opponent always
 * grey. The grey of `theirs` is also the part of a player's matches on the bench. Our matches
 * at home, on neutral ground and away are `ours` in blue, `neutral` in grey and `away` in sand.
 */
export const splitBarTones = [
  'positive',
  'neutral',
  'negative',
  'whole',
  'substituted',
  'came-on',
  'sent-off',
  'ours',
  'theirs',
  'away',
] as const

/** One part of the bar: how many it counts, and its colour. */
export type SplitBarPart = {
  count: number
  /** The word for the part in the legend (`SplitBar.Legend`). The bar doesn't show it. */
  label?: string
  /**
   * What the part shows instead of its count, such as `62%` or `1,8`. The count still sets the
   * length. It only has a use with `numbers`.
   */
  text?: string
  tone: SplitBarTone
}

export type SplitBarProps = Omit<ComponentPropsWithoutRef<'div'>, 'children'> & {
  /**
   * Whether each part shows its number. The bar is then thicker, in the full colour of each
   * tone.
   */
  numbers?: boolean
  /** The parts, in the order of the bar. A part of 0 is left out, unless `showEmpty` is set. */
  parts: readonly SplitBarPart[]
  /**
   * Keeps a part of 0 in the bar, as an empty part with a rim in the colour of its tone and its
   * number in it. When every part is 0, the parts are equally long. Without it a part of 0 is
   * left out. It only has a use with `numbers`.
   */
  showEmpty?: boolean
}

export type SplitBarTone = (typeof splitBarTones)[number]

/** The class of a tone: chart.css has the tones of a chart, split-bar.css the rest. */
const toneClass = (tone: SplitBarTone) =>
  (chartTones as readonly string[]).includes(tone) ? `hf-chart-tone-${tone}` : `hf-split-bar-tone-${tone}`

/**
 * A bar in parts side by side, each as long as its count, in the colour of its tone. It is
 * decoration (`aria-hidden`): a colour is never the only sign, so the page says the numbers
 * in a sentence next to it. A part with nothing in it is left out, unless `showEmpty` keeps it:
 * a pair of two numbers would otherwise show only one of them.
 *
 * With `numbers`, each part shows its number in the full colour of its tone, and is at least as
 * wide as its number: the bar then doesn't always show the shares exactly, which is accepted.
 * split-bar.css gives the look.
 */
export const SplitBar = ({ className, numbers = false, parts, showEmpty = false, ...props }: SplitBarProps) => {
  const shown = parts.filter(({ count }) => showEmpty || count > 0)
  // Parts that are all empty are as long as each other.
  const equal = showEmpty && shown.every(({ count }) => count === 0)
  const total = shown.reduce((sum, { count }) => sum + count, 0)
  // The counts are the flex-grow of the parts: together below 1, such as two small averages,
  // they would fill only that share of the bar. Then each counts its share of the whole.
  const whole = total > 0 && total < 1 ? total : 1

  return (
    <div
      {...props}
      aria-hidden="true"
      className={classNames('hf-split-bar', numbers && 'hf-split-bar-numbers', className)}
    >
      {shown.map(({ count, text, tone }, index) => (
        <span
          className={classNames('hf-split-bar-part', toneClass(tone), count === 0 && 'hf-split-bar-part-empty')}
          // A tone can come back, such as the greys of a place with many players.
          key={index}
          style={
            {
              '--hf-split-bar-count': equal ? 1 : count / whole,
              // The grey part keeps this share on a line of its own (split-bar.css).
              ...(numbers && tone === 'theirs'
                ? { '--hf-split-bar-share': equal ? 1 / shown.length : count / total }
                : {}),
            } as CSSProperties
          }
        >
          {numbers ? (text ?? formatNumber(count)) : null}
        </span>
      ))}
    </div>
  )
}

export type SplitBarLegendProps = Omit<ComponentPropsWithoutRef<'div'>, 'children'> & {
  /** The parts of its bar, each with its `label`. A part of 0 is left out, as in the bar. */
  parts: readonly (SplitBarPart & { label: string })[]
}

/**
 * The key of a bar with numbers: a small square in the full colour of each part and its word,
 * in the order of the bar, under the bar. It is decoration (`aria-hidden`), like the bar: the
 * page says the same in a sentence.
 */
const Legend = ({ className, parts, ...props }: SplitBarLegendProps) => (
  <div {...props} aria-hidden="true" className={classNames('hf-split-bar-legend', className)}>
    {parts
      .filter(({ count }) => count > 0)
      .map(({ label, tone }) => (
        <span className="hf-split-bar-legend-item" key={tone}>
          <span className={classNames('hf-split-bar-swatch', toneClass(tone))} />
          {label}
        </span>
      ))}
  </div>
)

// The name in React's developer tools and in the code examples in Storybook.
Legend.displayName = 'SplitBar.Legend'

SplitBar.Legend = Legend
