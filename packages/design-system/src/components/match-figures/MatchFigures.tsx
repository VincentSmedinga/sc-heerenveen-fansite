import type { ComponentPropsWithoutRef } from 'react'

import { formatNumber } from '../../number'
import { classNames } from '../classNames'
import { SplitBar } from '../split-bar/SplitBar'

/** How the numbers of a row are written: whole numbers, a percentage, or one decimal. */
export const matchFiguresUnits = ['count', 'percent', 'decimal'] as const

export type MatchFiguresClub = {
  /** The name of the club, written out, such as `Testdorp FC`. */
  name: string
  /** `ours` is sc Heerenveen, in blue; `theirs` is the opponent, in grey. */
  tone: 'ours' | 'theirs'
}

export type MatchFiguresProps = Omit<ComponentPropsWithoutRef<'div'>, 'children'> & {
  /** The club that plays away, on the right. */
  away: MatchFiguresClub
  /** The club that plays at home, on the left. */
  home: MatchFiguresClub
  /** The rows in the order they are shown. */
  rows: readonly MatchFiguresRow[]
}

/** One figure of the match: the number of the home club and of the club that plays away. */
export type MatchFiguresRow = {
  away: number
  home: number
  label: string
  /** How the numbers are written. `count` is the default. */
  unit?: (typeof matchFiguresUnits)[number]
}

/** A number as the row writes it: `3`, `62%` or `1,8`. */
const written = (value: number, unit: MatchFiguresRow['unit']) => {
  if (unit === 'percent') {
    return `${formatNumber(value)}%`
  }

  return unit === 'decimal' ? formatNumber(value, 1) : formatNumber(value)
}

/**
 * The figures of a match of the two clubs side by side: the clubs above, each with a swatch in
 * its colour, and a row for each figure, with the label centred above one bar in two parts. The
 * number of each club is in its own part, so the colour is never the only sign and a larger
 * number is not only a longer part. A part of 0 stays visible as an empty part with a rim. The
 * bars are decoration (`aria-hidden`); a screen reader gets a table with a caption, the label
 * as
 * the header of each row and the name of each club as the header of its column. It has no
 * heading and no card around it: put it in a `Card` under a heading. match-figures.css gives it
 * its look.
 */
export const MatchFigures = ({ away, className, home, rows, ...props }: MatchFiguresProps) => (
  <div {...props} className={classNames('hf-match-figures', className)}>
    <div aria-hidden="true" className="hf-match-figures-clubs">
      {[home, away].map((club, index) => (
        <span className="hf-match-figures-club" key={index}>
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
            parts={[
              { count: row.home, text: written(row.home, row.unit), tone: home.tone },
              { count: row.away, text: written(row.away, row.unit), tone: away.tone },
            ]}
            showEmpty
          />
        </div>
      ))}
    </div>
    {/* The box clips the table: a table inside a box of 1 pixel would still widen the page. */}
    <div className="hf-visually-hidden">
      <table>
        <caption>Cijfers van de wedstrijd</caption>
        <thead>
          <tr>
            <td />
            <th scope="col">{home.name}</th>
            <th scope="col">{away.name}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.label}>
              <th scope="row">{row.label}</th>
              <td>{written(row.home, row.unit)}</td>
              <td>{written(row.away, row.unit)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </div>
)
