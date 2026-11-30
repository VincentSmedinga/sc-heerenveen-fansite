import type { PublicStandingsRow } from '@fansite/db/queries'
import type { KeyFigure } from '@fansite/design-system'

import type { HomeAwayTally } from './matches'

import { type CompetitionChoice, leagueWords } from './competition'
import { ourClub } from './match-page'

/**
 * What the matches of the choice are called under the figures: "in de Eredivisie". The league
 * is named after the competitions of the matches counted (see `leagueWords`).
 */
const scopeOf = (choice: CompetitionChoice, competitions: Iterable<string>) =>
  ({
    all: 'in alle competities',
    cup: 'in de Beker',
    europe: 'in Europa',
    league: `in ${leagueWords(competitions)}`,
    playoffs: 'in de play-offs',
  })[choice]

/** A number in Dutch, with a point between the thousands. */
const numberText = (value: number) => value.toLocaleString('nl-NL')

/**
 * The key figures of Wedstrijden · Cijfers with all seasons: the matches played, how many we
 * won, drew and lost, and the goals for and against, all of the matches of the choice since
 * `since`, the first season we have matches of. `competitions` are those of these matches.
 * There is no place, because a table is one season's. Without a played match there is nothing
 * to count, and there are no figures.
 */
export function allSeasonsKeyFigures(
  total: HomeAwayTally,
  choice: CompetitionChoice,
  since: string,
  competitions: Iterable<string>,
): KeyFigure[] {
  if (total.played === 0) {
    return []
  }

  const scope = scopeOf(choice, competitions)

  return [
    {
      figure: numberText(total.played),
      label: total.played === 1 ? 'wedstrijd' : 'wedstrijden',
      note: `gespeeld ${scope} sinds ${since}`,
    },
    {
      figure: `${numberText(total.won)}–${numberText(total.drawn)}–${numberText(total.lost)}`,
      label: 'gewonnen, gelijk, verloren',
      note: `${scope} sinds ${since}`,
    },
    {
      figure: `${numberText(total.goalsFor)}–${numberText(total.goalsAgainst)}`,
      label: 'doelpunten',
      note: `voor en tegen ${scope} sinds ${since}`,
    },
  ]
}

/**
 * The key figures at the top of Wedstrijden · Cijfers (#1210): our place in the league of the
 * season (the Eredivisie, or the Eerste divisie in two seasons), the matches played, how many
 * we won, drew and lost, and the goals for and against. The place is the one of the table,
 * whatever the choice of competition, and is left out when the table has no row of us. The
 * other three count the matches of the choice, of which `competitions` are the competitions.
 * Without a played match there are no figures to count, so only the place is left, and a row
 * of fewer than two is no row.
 */
export function statisticsKeyFigures(
  standings: readonly PublicStandingsRow[],
  total: HomeAwayTally,
  choice: CompetitionChoice,
  competitions: Iterable<string>,
): KeyFigure[] {
  const scope = scopeOf(choice, competitions)
  const ours = standings.find((row) => row.club === ourClub && row.played > 0)
  const place: KeyFigure[] =
    ours === undefined ? [] : [{ figure: `${ours.position}e`, label: 'plek', note: `in de ${ours.competition}` }]
  const counted: KeyFigure[] =
    total.played === 0
      ? []
      : [
          {
            figure: numberText(total.played),
            label: total.played === 1 ? 'wedstrijd' : 'wedstrijden',
            note: `gespeeld ${scope}`,
          },
          {
            figure: `${total.won}–${total.drawn}–${total.lost}`,
            label: 'gewonnen, gelijk, verloren',
            note: scope,
          },
          {
            figure: `${numberText(total.goalsFor)}–${numberText(total.goalsAgainst)}`,
            label: 'doelpunten',
            note: `voor en tegen ${scope}`,
          },
        ]
  const figures = [...place, ...counted]

  return figures.length < 2 ? [] : figures
}
