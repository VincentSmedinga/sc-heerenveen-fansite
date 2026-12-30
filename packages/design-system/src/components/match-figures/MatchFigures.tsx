import type { ComponentPropsWithoutRef } from 'react'

import { formatNumber } from '../../number'
import { classNames } from '../classNames'
import { SplitBar } from '../split-bar/SplitBar'

/**
 * How the numbers of a row are written: whole numbers, a percentage, one decimal, or an average
 * with two.
 */
export const matchFiguresUnits = ['count', 'percent', 'decimal', 'average'] as const

export type MatchFiguresClub = {
  /** The name of the club, written out, such as `Testdorp FC`. */
  name: string
  /**
   * `ours` is sc Heerenveen or our matches at home, in blue; `theirs` is the opponent, in grey.
   * `neutral` is our matches on neutral ground, in grey, and `away` our matches away, in sand.
   */
  tone: 'away' | 'neutral' | 'ours' | 'theirs'
}

export type MatchFiguresProps = Omit<ComponentPropsWithoutRef<'div'>, 'children'> & {
  /** The club that plays away, on the right. */
  away: MatchFiguresClub
  /** The caption of the table for a screen reader: what the figures are. */
  caption?: string
  /** The club that plays at home, on the left. */
  home: MatchFiguresClub
  /**
   * A side between `home` and `away`, such as our matches on neutral ground: each bar then has
   * three parts, and each row a number `neutral`.
   */
  neutral?: MatchFiguresClub | undefined
  /** The rows in the order they are shown. */
  rows: readonly MatchFiguresRow[]
}

/**
 * One figure of the match: the number of each side. A side without a number, such as an average
 * over no matches, shows a dash and an empty part.
 */
export type MatchFiguresRow = {
  away: number | undefined
  home: number | undefined
  label: string
  /** The number of the side in the middle, only with `neutral`. */
  neutral?: number | undefined
  /** How the numbers are written. `count` is the default. */
  unit?: (typeof matchFiguresUnits)[number]
}

/** A number as the row writes it: `3`, `62%`, `1,8` or `1,85`, or a dash without one. */
const written = (value: number | undefined, unit: MatchFiguresRow['unit']) => {
  if (value === undefined) {
    return '–'
  }

  if (unit === 'percent') {
    return `${formatNumber(value)}%`
  }

  if (unit === 'average') {
    return formatNumber(value, 2)
  }

  return unit === 'decimal' ? formatNumber(value, 1) : formatNumber(value)
}

/**
 * Figures of two sides side by side, such as the two clubs of a match, or our matches at home
 * and away: the two names above, each with a swatch in its colour, and a row for each figure,
 * with the label centred above one bar in two parts. With `neutral` there is a third side in
 * the middle, with its name, its part and its column. The number of each side is in its own
 * part, so the colour is never the only sign and a larger number is not only a longer part. A
 * part of 0 stays visible as an empty part with a rim. The bars are decoration
 * (`aria-hidden`); a screen reader gets a table with `caption`, the label as the header of
 * each row and each name as the header of its column. It has no heading and no card around it:
 * put it in a `Card` under a heading. match-figures.css gives it its look.
 */
export const MatchFigures = ({
  away,
  caption = 'Cijfers van de wedstrijd',
  className,
  home,
  neutral,
  rows,
  ...props
}: MatchFiguresProps) => {
  // The sides in the order of the names, the parts and the columns, each with its number.
  const sides = [
    { club: home, key: 'home' },
    ...(neutral === undefined ? [] : [{ club: neutral, key: 'neutral' } as const]),
    { club: away, key: 'away' },
  ] as const

  return (
    <div {...props} className={classNames('hf-match-figures', className)}>
      <div aria-hidden="true" className="hf-match-figures-clubs">
        {sides.map(({ club, key }) => (
          <span className="hf-match-figures-club" key={key}>
            <span className={classNames('hf-match-figures-swatch', `hf-match-figures-swatch-${club.tone}`)} />
            {club.name}
          </span>
        ))}
      </div>
      <div aria-hidden="true" className="hf-match-figures-rows">
        {rows.map((row) => (
          <div className="hf-match-figures-row" key={row.label}>
            <span className="hf-match-figures-label">{row.label}</span>
            <SplitBar
              numbers
              parts={sides.map(({ club, key }) => ({
                count: row[key] ?? 0,
                text: written(row[key], row.unit),
                tone: club.tone,
              }))}
              showEmpty
            />
          </div>
        ))}
      </div>
      {/* The box clips the table: a table in a box of 1 pixel would still widen the page. */}
      <div className="hf-visually-hidden">
        <table>
          <caption>{caption}</caption>
          <thead>
            <tr>
              <td />
              {sides.map(({ club, key }) => (
                <th key={key} scope="col">
                  {club.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.label}>
                <th scope="row">{row.label}</th>
                {sides.map(({ key }) => (
                  <td key={key}>{written(row[key], row.unit)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
