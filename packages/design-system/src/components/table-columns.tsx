import { formatNumber } from '../number'
import { classNames } from './classNames'
import { MatchIcon, type MatchIconName } from './match-icon/MatchIcon'

/**
 * Where a column goes behind the button of `MoreColumns`: `true` where the block is narrow, and
 * `'narrow'` or `'narrowest'` only where it is narrower still, such as on a phone. A table that
 * is too wide for its card then loses a column at a time and no more than it must.
 */
export type MoreColumn = 'narrow' | 'narrowest' | boolean

/** The class that hides a column behind the button where it is meant to go (data-table.css). */
export const moreColumnClass = (more: MoreColumn | undefined) =>
  more === true
    ? 'hf-more-column'
    : more === 'narrow'
      ? 'hf-more-narrow'
      : more === 'narrowest'
        ? 'hf-more-narrowest'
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
 * icon has the name of the key, except where a match report draws the same thing: `goals`,
 * `substituted`, `substitutedOff`, `yellow` and `red` have `goal`, `in`, `out`, `yellowCard`
 * and `redCard`. The words of `won`, `drawn` and `lost` are those of `MarkRow` and
 * `FormChart`.
 *
 * The points come before the goals and the goal difference, as in every league table.
 *
 * The tables of the players have `played` (the matches he was in, also as a substitute),
 * `started` (the line-ups), `substituted` (the times he came on, `ingevallen`),
 * `substitutedOff` (the times he went off, `gewisseld`), `minutes`, `goals`, `assists`,
 * `yellow` and `red`; a yellow-red card counts as a yellow and a red card.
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
 * scored). The seasons in the squad are `seasons`.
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
  cleanSheets: { icon: 'cleanSheets', name: 'nul' },
  conceded: { icon: 'conceded', name: 'tegendoelpunten' },
  drawn: { icon: 'drawn', name: 'gelijk' },
  goalDifference: { icon: 'goalDifference', name: 'doelsaldo' },
  goalInvolvement: { icon: 'goalInvolvement', name: 'doelpunten en assists' },
  goals: { icon: 'goal', name: 'doelpunten' },
  goalsFor: { icon: 'goalsFor', name: 'doelpunten' },
  goalsPerMatch: { icon: 'goalsPerMatch', name: 'doelpunten per wedstrijd' },
  hattricks: { icon: 'hattricks', name: 'hattricks' },
  home: { icon: 'home', name: 'thuis' },
  lost: { icon: 'lost', name: 'verlies' },
  minutes: { icon: 'minutes', name: 'minuten' },
  minutesPerGoal: { icon: 'minutesPerGoal', name: 'minuten per doelpunt' },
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
 * The legend under a table: the icon and the word of each column, in the order of the columns,
 * with room between the items and no commas. A column can have a `note` in brackets, such as
 * `doelpunten (voor–tegen)`. It is something a page can show, in a `Text` or a paragraph, and
 * more text can follow it. When a sentence follows, ask for the `fullStop` here instead of
 * writing it after the legend: it is part of the last item, so it never stands alone at the
 * start of a line. While the last items are behind the button of `MoreColumns`, it stands
 * after the last item that shows. The icon and the first word of an item stay together; an
 * item longer than the line breaks after that (table-columns.css).
 */
export const tableLegend = (
  columns: readonly TableColumn[],
  { className, fullStop = false }: { className?: string; fullStop?: boolean } = {},
) => {
  // `goals` and `goalsFor` both say `doelpunten`, which is fine alone and beside `conceded`. In
  // one table they need other words (`doelpunten`, `doelpunten voor`, `doelpunten tegen`), and
  // nobody has asked for that table, so it is refused until someone does.
  if (columns.includes(tableColumns.goals) && columns.includes(tableColumns.goalsFor)) {
    throw new Error('goals and goalsFor say the same word and cannot share a table without new words')
  }

  const last = columns.length - 1
  // The last item that is not behind the button, which ends the legend while the others are.
  const lastShown = columns.findLastIndex((column) => column.more !== true)
  // With columns that go behind the button only on a narrower place, the last item that stays
  // differs by how narrow the place is: three steps (data-table.css), each with its own stop.
  const staged = columns.some((column) => column.more === 'narrow' || column.more === 'narrowest')
  const hiddenAt = (column: TableColumn, step: 1 | 2 | 3) =>
    column.more === true || (step >= 2 && column.more === 'narrow') || (step >= 3 && column.more === 'narrowest')
  const lastAt = ([1, 2, 3] as const).map((step) => columns.findLastIndex((column) => !hiddenAt(column, step)))

  return (
    <span className={classNames('hf-table-legend', className)}>
      {columns.map(({ icon, more, name, note }, index) => (
        <span className={classNames('hf-table-legend-item', moreColumnClass(more))} key={name}>
          <span className="hf-table-legend-head">
            <MatchIcon name={icon} /> {name.split(' ', 1)[0]}
          </span>
          {name.slice(name.split(' ', 1)[0]?.length)}
          {note === undefined ? '' : ` (${note})`}
          {fullStop && index === last ? <span className="hf-table-legend-stop">.</span> : null}
          {fullStop && !staged && index === lastShown && index !== last ? (
            <span className="hf-table-legend-stop-closed">.</span>
          ) : null}
          {fullStop && staged && index !== last && lastAt.includes(index) ? (
            <span
              className={classNames(
                ...lastAt.flatMap((at, step) => (at === index ? [`hf-table-legend-stop-${step + 1}`] : [])),
              )}
            >
              .
            </span>
          ) : null}
        </span>
      ))}
    </span>
  )
}

/** A goal difference with its sign: `+6`, `−2` (a real minus sign) or `0`. */
export const signedNumber = (value: number) =>
  value > 0 ? `+${formatNumber(value)}` : value < 0 ? `−${formatNumber(-value)}` : formatNumber(value)
