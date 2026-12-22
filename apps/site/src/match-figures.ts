import type { MatchFiguresRow } from '@fansite/design-system'

import { statsApiReportSource } from '@fansite/db/schema'
import { homeFirst } from '@fansite/design-system/score'

// The rows of the card Cijfers of a match (#2345): which figures the match has, in which order,
// and from whose side. The page of a match reads one row of `match_statistics`; this file
// decides what of it is shown.

/** The numbers of a row of `match_statistics`, from the side of sc Heerenveen. */
export type MatchStatisticsNumbers = {
  bigChancesAgainst: null | number
  bigChancesFor: null | number
  cornersAgainst: null | number
  cornersFor: null | number
  /** Expected goals as the database gives a decimal: a string such as `1.83`. */
  expectedGoalsAgainst: null | string
  expectedGoalsFor: null | string
  foulsAgainst: null | number
  foulsFor: null | number
  offsidesAgainst: null | number
  offsidesFor: null | number
  possessionAgainst: null | number
  possessionFor: null | number
  shotsAgainst: null | number
  shotsFor: null | number
  shotsOnTargetAgainst: null | number
  shotsOnTargetFor: null | number
  /** `TheStatsAPI` shows all figures; any other source only corners, fouls and offsides. */
  source: string
}

/** The rows of the old fansite: only these three, and a pair of 0–0 there is "not known". */
const oldFansiteRows = ['Hoekschoppen', 'Overtredingen', 'Buitenspel']

/** A decimal from the database as a number rounded to one decimal, or null when it is empty. */
const decimalOf = (value: null | string) => (value === null ? null : Math.round(Number(value) * 10) / 10)

/** One figure from the side of sc Heerenveen, before it is turned round for the home club. */
type Figure = {
  against: null | number
  label: string
  ours: null | number
  unit?: MatchFiguresRow['unit']
}

/**
 * The rows of the card, in the order of the card, from the side of the home club: expected
 * goals (xG), possession, shots, shots on target, big chances, corners, fouls and offsides. A
 * figure of which one number is empty is left out and the others stay; a match without any
 * figure has no rows, and then no card. A row of the old fansite has only corners, fouls and
 * offsides, and leaves out a figure of 0–0, which meant "not known" there; a 0–0 of TheStatsAPI
 * is a number.
 */
export function figuresOf(statistics: MatchStatisticsNumbers, home: boolean): MatchFiguresRow[] {
  const figures: Figure[] = [
    {
      against: decimalOf(statistics.expectedGoalsAgainst),
      label: 'Verwachte doelpunten (xG)',
      ours: decimalOf(statistics.expectedGoalsFor),
      unit: 'decimal',
    },
    { against: statistics.possessionAgainst, label: 'Balbezit', ours: statistics.possessionFor, unit: 'percent' },
    { against: statistics.shotsAgainst, label: 'Schoten', ours: statistics.shotsFor },
    { against: statistics.shotsOnTargetAgainst, label: 'Schoten op doel', ours: statistics.shotsOnTargetFor },
    { against: statistics.bigChancesAgainst, label: 'Grote kansen', ours: statistics.bigChancesFor },
    { against: statistics.cornersAgainst, label: 'Hoekschoppen', ours: statistics.cornersFor },
    { against: statistics.foulsAgainst, label: 'Overtredingen', ours: statistics.foulsFor },
    { against: statistics.offsidesAgainst, label: 'Buitenspel', ours: statistics.offsidesFor },
  ]
  const old = statistics.source !== statsApiReportSource

  return figures.flatMap(({ against, label, ours, unit }): MatchFiguresRow[] => {
    if (ours === null || against === null) {
      return []
    }

    if (old && (!oldFansiteRows.includes(label) || (ours === 0 && against === 0))) {
      return []
    }

    const [atHome, away] = homeFirst(home, ours, against)
    const row = { away, home: atHome, label }

    return [unit === undefined ? row : { ...row, unit }]
  })
}
