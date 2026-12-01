import type { PublicStandingsRow } from '@fansite/db/queries'

import { type KeyFigure, signedNumber } from '@fansite/design-system'
import { formatNumber } from '@fansite/design-system/number'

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
      figure: formatNumber(total.played),
      label: total.played === 1 ? 'wedstrijd' : 'wedstrijden',
      note: `gespeeld ${scope} sinds ${since}`,
    },
    {
      figure: `${formatNumber(total.won)}–${formatNumber(total.drawn)}–${formatNumber(total.lost)}`,
      label: 'gewonnen, gelijk, verloren',
      note: `${scope} sinds ${since}`,
    },
    {
      figure: `${formatNumber(total.goalsFor)}–${formatNumber(total.goalsAgainst)}`,
      label: 'doelpunten',
      note: `voor en tegen ${scope} sinds ${since}`,
    },
  ]
}

/**
 * The key figures of the theme page Rondom, of the matches of the choice: the average number of
 * visitors at home, the home match with the most visitors, with its opponent, and the number of
 * different referees. A figure we have no data for is left out. `since` is the first season,
 * for the page with all seasons.
 */
export function aroundKeyFigures(
  {
    average,
    most,
    referees,
  }: {
    average: number | undefined
    most: undefined | { attendance: null | number; opponent: string }
    referees: number
  },
  choice: CompetitionChoice,
  competitions: Iterable<string>,
  since?: string,
): KeyFigure[] {
  const scope = `${scopeOf(choice, competitions)}${since === undefined ? '' : ` sinds ${since}`}`

  return [
    ...(average === undefined
      ? []
      : [{ figure: formatNumber(average), label: 'toeschouwers', note: `gemiddeld thuis ${scope}` }]),
    ...(most === undefined || most.attendance === null
      ? []
      : [
          { figure: formatNumber(most.attendance), label: 'het meest thuis', note: `tegen ${most.opponent}, ${scope}` },
        ]),
    ...(referees === 0
      ? []
      : [
          { figure: formatNumber(referees), label: referees === 1 ? 'scheidsrechter' : 'scheidsrechters', note: scope },
        ]),
  ]
}

/**
 * The key figures of the theme page Doelpunten: the goals for and against, our goals per match
 * and how often we kept a clean sheet, all of the matches of the choice. `since` is the first
 * season, for the page with all seasons. Without a played match there is nothing to count, and
 * there are no figures.
 */
export function goalsKeyFigures(
  total: HomeAwayTally,
  cleanSheets: number,
  choice: CompetitionChoice,
  competitions: Iterable<string>,
  since?: string,
): KeyFigure[] {
  if (total.played === 0) {
    return []
  }

  const scope = `${scopeOf(choice, competitions)}${since === undefined ? '' : ` sinds ${since}`}`

  return [
    {
      figure: `${formatNumber(total.goalsFor)}–${formatNumber(total.goalsAgainst)}`,
      label: 'doelpunten',
      note: `voor en tegen ${scope}`,
    },
    {
      figure: formatNumber(total.goalsFor / total.played, 2),
      label: 'doelpunten per wedstrijd',
      note: `door ons ${scope}`,
    },
    { figure: formatNumber(cleanSheets), label: 'keer de nul gehouden', note: scope },
  ]
}

/**
 * The key figures of the theme page Resultaten: the matches played, how many we won, drew and
 * lost, the points per match and the goal difference, all of the matches of the choice. The
 * points per match are 3 for a win and 1 for a draw in every match counted, also in the cup, as
 * the card Resultaten per hoofdtrainer counts them. `since` is the first season, for the page
 * with all seasons. Without a played match there is nothing to count, and there are no figures.
 */
export function resultsKeyFigures(
  total: HomeAwayTally,
  choice: CompetitionChoice,
  competitions: Iterable<string>,
  since?: string,
): KeyFigure[] {
  if (total.pointsPerMatch === undefined) {
    return []
  }

  const scope = `${scopeOf(choice, competitions)}${since === undefined ? '' : ` sinds ${since}`}`

  return [
    {
      figure: formatNumber(total.played),
      label: total.played === 1 ? 'wedstrijd' : 'wedstrijden',
      note: `gespeeld ${scope}`,
    },
    {
      figure: `${formatNumber(total.won)}–${formatNumber(total.drawn)}–${formatNumber(total.lost)}`,
      label: 'gewonnen, gelijk, verloren',
      note: scope,
    },
    {
      figure: formatNumber(total.pointsPerMatch, 2),
      label: 'punten per wedstrijd',
      note: `3 voor winst en 1 voor gelijk, ${scope}`,
    },
    {
      figure: signedNumber(total.goalsFor - total.goalsAgainst),
      label: 'doelsaldo',
      note: `${formatNumber(total.goalsFor)} voor en ${formatNumber(total.goalsAgainst)} tegen ${scope}`,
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
            figure: formatNumber(total.played),
            label: total.played === 1 ? 'wedstrijd' : 'wedstrijden',
            note: `gespeeld ${scope}`,
          },
          {
            figure: `${formatNumber(total.won)}–${formatNumber(total.drawn)}–${formatNumber(total.lost)}`,
            label: 'gewonnen, gelijk, verloren',
            note: scope,
          },
          {
            figure: `${formatNumber(total.goalsFor)}–${formatNumber(total.goalsAgainst)}`,
            label: 'doelpunten',
            note: `voor en tegen ${scope}`,
          },
        ]
  const figures = [...place, ...counted]

  return figures.length < 2 ? [] : figures
}
