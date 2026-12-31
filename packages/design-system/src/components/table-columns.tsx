import type { ReactNode } from 'react'

import { formatNumber } from '../number'
import { classNames } from './classNames'
import { MatchIcon, type MatchIconName } from './match-icon/MatchIcon'

/**
 * Where a column goes behind the button of `MoreColumns`: `true` where the block is narrow, and
 * `'narrow'`, `'narrower'`, `'narrowest'` or `'tiny'` only where it is narrower still,
 * such as on a phone. A table that is too wide for its card then loses a column at a time
 * and no more than it must.
 */
export type MoreColumn = 'narrow' | 'narrower' | 'narrowest' | 'tiny' | boolean

/** The class that hides a column behind the button where it is meant to go (data-table.css). */
export const moreColumnClass = (more: MoreColumn | undefined) =>
  more === true
    ? 'hf-more-column'
    : more === 'narrow'
      ? 'hf-more-narrow'
      : more === 'narrower'
        ? 'hf-more-narrower'
        : more === 'narrowest'
          ? 'hf-more-narrowest'
          : more === 'tiny'
            ? 'hf-more-tiny'
            : undefined

/** A column of a table: its icon and the whole word that a screen reader says. */
export type TableColumn = {
  /** The icon the header shows instead of a letter, and the legend shows beside the word. */
  icon: MatchIconName
  /**
   * The column is behind the button of `MoreColumns`, so its item in the legend goes with it
   * (see `DataTableColumn`).
   */
  more?: MoreColumn
  /** The whole word, such as `gespeeld`: what a screen reader says and the legend gives. */
  name: string
  /** What the cells hold, if the word alone does not say it, such as `voor–tegen`. */
  note?: string
}

/**
 * The columns of every table, in one place: each has an icon of `MatchIcon` and one word. The
 * icon has the name of the key, except where a match record draws the same thing: `goals`,
 * `substituted`, `substitutedOff`, `yellow` and `red` have `goal`, `in`, `out`, `yellowCard`
 * and `redCard`. The words of `won`, `drawn` and `lost` are those of `MarkRow` and
 * `FormChart`.
 *
 * The points come before the goals and the goal difference, as in every league table.
 *
 * The tables of the players have `played` (the matches he was in, also as a substitute),
 * `started` (the line-ups), `substituted` (the times he came on, `ingevallen`),
 * `substitutedOff` (the times he went off, `gewisseld`), `minutes`, `goals`, `assists`,
 * `yellow` and `red`; two yellow cards in one match count as one yellow and one red card.
 * The minutes stand right after `played`, and in a table without `played`, such as Alle
 * spelers, at the front of the figures (#1950): a reader finds them in the same place in
 * every table of players.
 *
 * The table of the goals per quarter has `goalsFor` (a ball with a green plus) next to
 * `conceded` (a ball with a red minus): the plus only means something beside the minus.
 * Everywhere else the goals are `goals`, a plain ball. Both say `doelpunten`, as `conceded`
 * says `tegendoelpunten`, and no table has both.
 *
 * The card of the goals and assists together has `goalInvolvement`, named `doelpunten en
 * assists`: the boot of the assists kicking a small ball. It stands after `goals` and
 * `assists`.
 *
 * The card of the minutes per goal has `minutesPerGoal`: the clock of the minutes with a small
 * ball cut in.
 *
 * The card of the share of the playing time has `playingTimeShare` (`aandeel speeltijd`), the
 * card of the whole matches `wholeMatches` and the card of the goals of the substitutes
 * `substituteGoals` (`doelpunten als invaller`).
 *
 * The lists of all time of the players have `hattricks` and `penalties` (the penalties they
 * scored). The seasons in the squad are `seasons`. The ranking of the players by how
 * often they scored twice or more in a match has `multipleGoals` (`meerdere doelpunten`).
 *
 * The table that sets the matches at home beside those away has `home` and `away`.
 *
 * The table of a goalkeeper on the page of a player has `cleanSheets` (the matches in which he
 * kept a clean sheet) and `conceded` (the goals he conceded), both over the matches he played
 * from start to end.
 */
export const tableColumns = {
  assists: { icon: 'assists', name: 'assists' },
  average: { icon: 'average', name: 'gemiddelde score' },
  away: { icon: 'away', name: 'uit' },
  cleanSheets: { icon: 'cleanSheets', name: 'de nul' },
  conceded: { icon: 'conceded', name: 'tegendoelpunten' },
  drawn: { icon: 'drawn', name: 'gelijk' },
  goalDifference: { icon: 'goalDifference', name: 'doelsaldo' },
  goalInvolvement: { icon: 'goalInvolvement', name: 'doelpunten en assists' },
  goals: { icon: 'goal', name: 'doelpunten' },
  goalsFor: { icon: 'goalsFor', name: 'doelpunten' },
  hattricks: { icon: 'hattricks', name: 'hattricks' },
  home: { icon: 'home', name: 'thuis' },
  lost: { icon: 'lost', name: 'verlies' },
  minutes: { icon: 'minutes', name: 'minuten' },
  minutesPerGoal: { icon: 'minutesPerGoal', name: 'minuten per doelpunt' },
  multipleGoals: { icon: 'doubles', name: 'meerdere doelpunten' },
  penalties: { icon: 'penalties', name: 'strafschoppen' },
  played: { icon: 'played', name: 'gespeeld' },
  playingTimeShare: { icon: 'playingTimeShare', name: 'aandeel speeltijd' },
  points: { icon: 'points', name: 'punten' },
  pointsPerMatch: { icon: 'pointsPerMatch', name: 'punten per wedstrijd' },
  red: { icon: 'redCard', name: 'rood' },
  seasons: { icon: 'seasons', name: 'seizoenen' },
  started: { icon: 'started', name: 'basis' },
  substituted: { icon: 'in', name: 'ingevallen' },
  substitutedOff: { icon: 'out', name: 'gewisseld' },
  substituteGoals: { icon: 'substituteGoals', name: 'doelpunten als invaller' },
  wholeMatches: { icon: 'wholeMatches', name: 'volle wedstrijden' },
  won: { icon: 'won', name: 'winst' },
  yellow: { icon: 'yellowCard', name: 'geel' },
} as const satisfies Record<string, TableColumn>

/**
 * An item of a legend for letters or another sign that a column has no icon for, such as `W`
 * with `wedstrijden`: the sign stands where an icon would.
 */
export type LegendSign = { abbreviation: ReactNode; more?: MoreColumn; name: string }

/**
 * The legend under a table: the icon (or sign) and the word of each column, in the order of the
 * columns, with room between the items, no commas and no full stop. A column can have a `note`
 * in brackets, such as `doelpunten (voor–tegen)`. It is something a page can show, in a `Text`
 * or a paragraph. The legend is a block, so a sentence that follows it starts on a line of its
 * own, and a screen reader hears a pause before it. An icon stays with its word, except on a
 * line hardly wider than the icon, and a word longer than the line is hyphenated
 * (table-columns.css).
 */
export const tableLegend = (
  columns: readonly (LegendSign | TableColumn)[],
  { className }: { className?: string } = {},
) => {
  // `goals` and `goalsFor` both say `doelpunten`, which is fine alone and beside `conceded`. In
  // one table they need other words (`doelpunten`, `doelpunten voor`, `doelpunten tegen`), and
  // nobody has asked for that table, so it is refused until someone does.
  if (columns.includes(tableColumns.goals) && columns.includes(tableColumns.goalsFor)) {
    throw new Error('goals and goalsFor say the same word and cannot share a table without new words')
  }

  return (
    <span className={classNames('hf-table-legend', className)}>
      {columns.map((column) => {
        const { more, name } = column
        // An icon or a drawn mark stays with the first word. A sign of letters is text, which
        // may be long ("Resultaat: gewonnen–gelijk–verloren") and then breaks like any text.
        const sign = 'icon' in column ? <MatchIcon name={column.icon} /> : column.abbreviation
        const isText = typeof sign === 'string'

        return (
          <span className={classNames('hf-table-legend-item', moreColumnClass(more))} key={name}>
            {isText ? (
              `${sign} ${name}`
            ) : (
              <>
                {/*
                  A browser may break beside an icon, also at a no-break space, so the two are
                  kept in one piece. The word stays one piece of text, or the browser can't
                  hyphenate it in the right place (#2868).
                */}
                <span className="hf-table-legend-head">
                  {sign}
                  {'\u00a0'}
                </span>
                {name}
              </>
            )}
            {'note' in column && column.note !== undefined ? ` (${column.note})` : ''}
          </span>
        )
      })}
    </span>
  )
}

/*
 * The explanations under a legend that have no icon or sign of their own, such as "Een
 * streepje: …": each on a line of its own, with white space between the legend and the first
 * (table-columns.css). Leave out what does not hold. Without one there is nothing, so a table
 * without items and without explanations gets no legend: pass the result as its `legend`.
 */
const legendNotes = (notes: readonly (false | ReactNode)[]) => {
  const present = notes.filter((note) => note !== false && note !== null && note !== undefined && note !== '')

  return present.length === 0
    ? undefined
    : present.map((note, index) => (
        // The notes of a legend keep their order, so their place names them.
        <span className="hf-table-footnote" key={index}>
          {note}
        </span>
      ))
}

/**
 * A whole legend: the items (see `tableLegend`) and then the explanations without an item (see
 * `legendNotes`), or nothing when there is neither.
 */
export const legendOf = (items: readonly (LegendSign | TableColumn)[], notes: readonly (false | ReactNode)[] = []) => {
  const lines = legendNotes(notes)

  return items.length === 0 && lines === undefined ? undefined : (
    <>
      {items.length > 0 ? tableLegend(items) : null}
      {lines}
    </>
  )
}

/** A goal difference with its sign: `+6`, `−2` (a real minus sign) or `0`. */
export const signedNumber = (value: number) =>
  value > 0 ? `+${formatNumber(value)}` : value < 0 ? `−${formatNumber(-value)}` : formatNumber(value)
