import type { PublicMatch, PublicStandingsRow } from '@fansite/db/queries'

import { type KeyFigure, signedNumber } from '@fansite/design-system'
import { formatNumber } from '@fansite/design-system/number'

import type { CompetitionTally } from './competitionTally'
import type { CountryTally } from './countryTally'
import type { HomeAwayTally } from './matches'
import type { PlayerGoals } from './player-goals'

import { type CompetitionChoice, leagueWords } from './competition'
import { cupRunning, type CupSeason, cupStageOf, cupWon, type EuropeSeason, europeStageOf } from './cup-europe-seasons'
import { ourClub } from './match-page'
import { listOf } from './match-search'
import { type PointsCount, pointsOfSeason, pointsRule, threePoints } from './points'
import {
  assistCountsOf,
  assistsKnownEnough,
  cardsPartly,
  goalkeeperRows,
  listedPlayers,
  type ReportFigures,
} from './report-figures'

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

type CompetitionMatch = Pick<PublicMatch, 'goalsAgainst' | 'goalsFor' | 'status'>

type CupSeasonMatch = Pick<
  PublicMatch,
  'competition' | 'extraTime' | 'goalsAgainst' | 'goalsFor' | 'penaltiesAgainst' | 'penaltiesFor' | 'status'
>

/**
 * The figures that count every season: the matches played, how many we won, drew and lost, and
 * the goals for and against, all of the matches of the choice since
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
 * The key figures of the theme page Rondom, of the matches of the choice, in the order of its
 * cards: the number of different referees, the average number of visitors at home and the home
 * match with the most visitors, with its opponent. A figure we have no data for is left out.
 * `since` is the first season, for the page with all seasons.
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
    ...(referees === 0
      ? []
      : [
          { figure: formatNumber(referees), label: referees === 1 ? 'scheidsrechter' : 'scheidsrechters', note: scope },
        ]),
    ...(average === undefined
      ? []
      : [{ figure: formatNumber(average), label: 'toeschouwers', note: `gemiddeld thuis ${scope}` }]),
    ...(most === undefined || most.attendance === null
      ? []
      : [
          { figure: formatNumber(most.attendance), label: 'het meest thuis', note: `tegen ${most.opponent}, ${scope}` },
        ]),
  ]
}

/**
 * The key figures of the theme page Beker, since `since`, the first season we have matches of:
 * the matches played in the KNVB Beker and how often we won it (`cupWins`). The matches come
 * from the tally per competition (`competitions`). Without a match in the cup there are no
 * figures.
 */
export function cupKeyFigures(
  { competitions, cupWins }: { competitions: readonly CompetitionTally[]; cupWins: number },
  since: string,
): KeyFigure[] {
  const cup = competitions.find(({ value }) => value === 'knvb-beker')?.played ?? 0

  return cup === 0
    ? []
    : [
        {
          figure: formatNumber(cup),
          label: `${cup === 1 ? 'wedstrijd' : 'wedstrijden'} in de beker`,
          note: `gespeeld sinds ${since}`,
        },
        {
          figure: formatNumber(cupWins),
          label: 'keer de beker gewonnen',
          note: `de gewonnen finales sinds ${since}`,
        },
      ]
}

/**
 * The two key figures of the page of one season of the cup (#2805): how far we got, and the
 * goals for and against. `matches` are the matches of the season that the choice Beker counts,
 * the first first: the KNVB Beker and the Johan Cruijff Schaal. `season` is what
 * `cupSeasonsOf` says of the KNVB Beker. The goals count both, and how far we got only the
 * KNVB Beker (#2813). A shoot-out counts for no goal. When we don't know how far we got, the
 * first figure is the number of matches in the KNVB Beker. In a season with only the Schaal
 * (`season` is then left out, or nothing of the KNVB Beker was played), it is the number of
 * matches for the Schaal. Without a played match with a result there are no figures.
 */
export function cupSeasonKeyFigures(
  matches: readonly CupSeasonMatch[],
  season: Pick<CupSeason, 'outIn' | 'progress'> | undefined,
): KeyFigure[] {
  const played = playedWithResult(matches)

  if (played.length === 0) {
    return []
  }

  const cup = played.filter((match) => match.competition === 'KNVB Beker')
  const matchWords = (count: number) => (count === 1 ? 'wedstrijd' : 'wedstrijden')
  // A season without a match in the KNVB Beker has no season of its own: only the Schaal.
  if (season === undefined || cup.length === 0) {
    const note = 'om de Johan Cruijff Schaal'

    return [
      { figure: formatNumber(played.length), label: matchWords(played.length), note },
      seasonGoalsFigure(played, false),
    ]
  }

  const stage = cupStageOf(season)
  // The number of matches says nothing when the first figure has it already.
  const goals = seasonGoalsFigure(played, stage !== undefined || cup.length !== played.length)

  if (stage === undefined) {
    return [{ figure: formatNumber(cup.length), label: matchWords(cup.length), note: 'in de beker' }, goals]
  }
  if (stage === cupWon) {
    return [{ figure: cupWon, label: 'de beker', note: finalNoteOf(cup.at(-1)!) }, goals]
  }
  if (stage === cupRunning) {
    return [{ figure: cupRunning, label: 'in de beker' }, goals]
  }

  return [{ figure: stage, label: 'zo ver kwamen we', note: 'in de beker' }, goals]
}

/**
 * The key figures of the theme page Europa, since `since`, the first season we have matches of:
 * the matches played in Europe and the number of countries of our opponents there. Both come
 * from the tally per country (`countries`), the same numbers as in the card Europa per land.
 * Without a European match there are no figures, and the countries are left out when we know
 * none.
 */
export function europeKeyFigures(countries: readonly CountryTally[], since: string): KeyFigure[] {
  const europe = countries.reduce((sum, { played }) => sum + played, 0)
  const known = countries.filter(({ country }) => country !== null).length

  return [
    ...(europe === 0
      ? []
      : [
          {
            figure: formatNumber(europe),
            label: `${europe === 1 ? 'wedstrijd' : 'wedstrijden'} in Europa`,
            note: `gespeeld sinds ${since}`,
          },
        ]),
    ...(known === 0
      ? []
      : [
          {
            figure: formatNumber(known),
            label: known === 1 ? 'land' : 'landen',
            note: `van onze Europese tegenstanders sinds ${since}`,
          },
        ]),
  ]
}

/**
 * The two key figures of the page of one European season (#2806), as `cupSeasonKeyFigures`:
 * how far we got, in the tournament of our last match, and the goals of all European matches.
 * `season` is what `europeSeasonsOf` says of them. When we don't know the round, the first
 * figure is the number of matches, in each tournament of the season.
 */
export function europeSeasonKeyFigures(
  matches: readonly CompetitionMatch[],
  season: Pick<EuropeSeason, 'progress' | 'tournaments'> | undefined,
): KeyFigure[] {
  const played = playedWithResult(matches)

  // Every match of a European season is of a tournament of it, so `season` is there.
  if (season === undefined || played.length === 0) {
    return []
  }

  const stage = europeStageOf(season)
  const goals = seasonGoalsFigure(played, stage !== undefined)

  if (stage === undefined) {
    const label = played.length === 1 ? 'wedstrijd' : 'wedstrijden'
    const note = `in ${listOf(season.tournaments.map((tournament) => `de ${tournament}`))}`

    return [{ figure: formatNumber(played.length), label, note }, goals]
  }

  return [{ figure: stage, label: 'zo ver kwamen we', note: `in de ${season.tournaments.at(-1)!}` }, goals]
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
 * The key figures of the theme page Historie, of the matches of the choice since `since`, the
 * first season we have matches of: the number of seasons with such a match (`seasons`), and
 * then the matches, won, drawn and lost, and the goals, as for all seasons (see
 * `allSeasonsKeyFigures`). Without a played match there are no figures.
 */
export function historyKeyFigures(
  seasons: number,
  total: HomeAwayTally,
  choice: CompetitionChoice,
  since: string,
  competitions: Iterable<string>,
): KeyFigure[] {
  const names = [...competitions]
  const counted = allSeasonsKeyFigures(total, choice, since, names)

  return counted.length === 0
    ? []
    : [
        {
          figure: formatNumber(seasons),
          label: `${seasons === 1 ? 'seizoen' : 'seizoenen'} sinds ${since}`,
          note: `met een wedstrijd ${scopeOf(choice, names)}`,
        },
        ...counted,
      ]
}

/**
 * The key figures of the theme page Doelpunten of Spelers: the goals of our players, how many
 * of them scored, the penalties they scored and the own goals, all of the matches of the
 * choice. The own goals are of both kinds, and the note says how many of them were for us (the
 * opponent scored in his own goal) and how many against us (a player of ours did). `since` is
 * the first season, for the page with all seasons. Without a played match there is nothing to
 * count, and there are no figures.
 *
 * With the figures of the match reports (`reports`, #2311) the third figure is the goals with
 * an assist, and its note says from how many matches with a report they come, so it can't pass
 * for the whole season. It is there only when a report has an assist; without reports, without
 * an assist and on the page with all seasons, which reads none, the third is the penalties.
 *
 * A total that only counts what we know says so (#2610): the goals of the players are "16 van
 * de 104" when we don't know every scorer, and the goals with an assist "6 van de 50" when
 * `wholeReports`, the figures of the whole season, are under the limit of the assists.
 */
export function playerGoalsKeyFigures(
  goals: PlayerGoals,
  choice: CompetitionChoice,
  competitions: Iterable<string>,
  since?: string,
  reports?: Pick<ReportFigures, 'known' | 'played' | 'players'>,
  wholeReports?: Pick<ReportFigures, 'known' | 'played' | 'players'>,
): KeyFigure[] {
  if (goals.played === 0) {
    return []
  }

  const scope = `${scopeOf(choice, competitions)}${since === undefined ? '' : ` sinds ${since}`}`
  const own = goals.ownGoalsFor + goals.ownGoalsAgainst
  // The goals with an assist come from the reports, so the note says how many matches have one.
  const assists = reports?.players.reduce((total, player) => total + player.assists, 0) ?? 0
  // Under the limit of the assists (#2609), judged on the whole season, the figure says out
  // of how many goals it counts (#2610).
  const partly = wholeReports !== undefined && !assistsKnownEnough(assistCountsOf(wholeReports))
  const third =
    reports !== undefined && reports.known > 0 && assists > 0
      ? {
          ...assistFigure(reports, assists, partly),
          note: `${partly ? `${assistGoalsWords(reports)}, ` : ''}${scope}, uit ${formatNumber(reports.known)} van ${formatNumber(reports.played)} ${reports.played === 1 ? 'wedstrijd' : 'wedstrijden'} met een opstelling`,
        }
      : {
          figure: formatNumber(goals.penalties),
          label: goals.penalties === 1 ? 'strafschop benut' : 'strafschoppen benut',
          note: scope,
        }
  // A total that only counts what we know says so (#2610).
  const unknown = goals.goals < goals.allGoals

  return [
    {
      figure: unknown
        ? `${formatNumber(goals.goals)} van de ${formatNumber(goals.allGoals)}`
        : formatNumber(goals.goals),
      label: (unknown ? goals.allGoals : goals.goals) === 1 ? 'doelpunt van spelers' : 'doelpunten van spelers',
      note: scope,
    },
    {
      figure: formatNumber(goals.scorers),
      label: goals.scorers === 1 ? 'speler scoorde' : 'spelers scoorden',
      note: scope,
    },
    third,
    {
      figure: formatNumber(own),
      label: own === 1 ? 'eigen doelpunt' : 'eigen doelpunten',
      note: `${formatNumber(goals.ownGoalsFor)} voor ons, ${formatNumber(goals.ownGoalsAgainst)} tegen ons`,
    },
  ]
}

/**
 * The number and the word of the goals with an assist: `partly`, out of the goals of the
 * matches with a report that can have one (`assistCountsOf`: no penalty, no "Geen assist").
 */
function assistFigure(reports: Pick<ReportFigures, 'known' | 'played' | 'players'>, assists: number, partly: boolean) {
  const { goals } = assistCountsOf(reports)
  const counted = partly ? goals : assists

  return {
    figure: partly ? `${formatNumber(assists)} van de ${formatNumber(goals)}` : formatNumber(assists),
    label: counted === 1 ? 'doelpunt met een assist' : 'doelpunten met een assist',
  }
}

/** The matches with a result, which the figures of a season count. */
const playedWithResult = <Match extends CompetitionMatch>(matches: readonly Match[]) =>
  matches.filter((match) => match.status === 'played' && match.goalsFor !== null && match.goalsAgainst !== null)

/** How a won final was won. */
function finalNoteOf({ extraTime, penaltiesAgainst, penaltiesFor }: CupSeasonMatch) {
  if (penaltiesFor !== null && penaltiesAgainst !== null) {
    return 'na strafschoppen in de finale'
  }

  return extraTime ? 'na verlenging in de finale' : 'in de finale'
}

/**
 * The goals for and against of the matches of a season. With `counted` the note says how many
 * matches they are of; without it the first figure says that.
 */
function seasonGoalsFigure(played: readonly CompetitionMatch[], counted: boolean): KeyFigure {
  const sum = (pick: (match: CompetitionMatch) => null | number) =>
    played.reduce((total, match) => total + (pick(match) ?? 0), 0)
  const matchWords = played.length === 1 ? 'wedstrijd' : 'wedstrijden'

  return {
    figure: `${formatNumber(sum((match) => match.goalsFor))}–${formatNumber(sum((match) => match.goalsAgainst))}`,
    label: 'doelpunten',
    note: counted ? `voor en tegen in ${formatNumber(played.length)} ${matchWords}` : 'voor en tegen',
  }
}

/** What the goals of `assistFigure` leave out, in the words of `partlyKnownAssists`. */
const assistGoalsWords = ({ players }: Pick<ReportFigures, 'players'>) =>
  players.some((player) => player.goalsWithoutAssist > 0)
    ? 'van de doelpunten die een assist kunnen hebben'
    : 'zonder strafschoppen'

/**
 * The key figures of the theme page Speeltijd of Spelers: the players who stood in a match
 * report, how often a goalkeeper kept a clean sheet (the sum of the card Doelmannen), the
 * cards, and how many of the played matches have a report that counts. That last one says how
 * much of the rest to believe. A card counts as `cardsCounted` says, so the yellow and the red
 * add up to the cards. Without a played match there are no figures. When none of the played
 * matches has a report, for a competition that has none in a season that does, only the last
 * figure is left: it says that, and the other three would be zeros.
 */
export function playerPlayingTimeKeyFigures(
  figures: Pick<ReportFigures, 'everyGoal' | 'known' | 'played' | 'players' | 'unreported'>,
  choice: CompetitionChoice,
  competitions: Iterable<string>,
): KeyFigure[] {
  if (figures.played === 0) {
    return []
  }

  const scope = scopeOf(choice, competitions)
  const { players } = figures
  // The rows of the tables, so the two always say the same (#2834).
  const played = listedPlayers(players, figures.everyGoal).length
  const sum = (count: (player: (typeof players)[number]) => number) =>
    players.reduce((total, player) => total + count(player), 0)
  // The clean sheets of the card Doelmannen, so the two always say the same.
  const cleanSheets = goalkeeperRows(players).reduce((total, row) => total + row.cleanSheets, 0)
  const yellow = sum((player) => player.yellowCards) + (figures.unreported?.unattributed.yellow ?? 0)
  const red = sum((player) => player.redCards) + (figures.unreported?.unattributed.red ?? 0)
  const cards = yellow + red
  const coverage = {
    figure: `${formatNumber(figures.known)} van ${formatNumber(figures.played)}`,
    label: figures.played === 1 ? 'wedstrijd met een opstelling' : 'wedstrijden met een opstelling',
    note: scope,
  }

  const cardsFigure = {
    figure: formatNumber(cards),
    label: `${cards === 1 ? 'kaart' : 'kaarten'}: ${formatNumber(yellow)} geel, ${formatNumber(red)} rood`,
    note: scope,
  }

  // With cards from the pages of the seasons we may miss some: a nought is then not sure.
  const sure = cards > 0 || !cardsPartly(figures)

  if (figures.known === 0) {
    return figures.unreported === undefined || !sure ? [coverage] : [cardsFigure, coverage]
  }

  return [
    {
      figure: formatNumber(played),
      label: played === 1 ? 'speler gespeeld' : 'spelers gespeeld',
      note: scope,
    },
    {
      figure: formatNumber(cleanSheets),
      label: 'keer de nul gehouden',
      note: scope,
    },
    ...(sure ? [cardsFigure] : []),
    coverage,
  ]
}

/**
 * The key figures of the theme page Selecties of Spelers, over all seasons (see
 * `playerSquadsOf`): the players with a row in a squad since `since`, the seasons with a
 * squad, the countries the players come from, and the most seasons one player was in a squad.
 * They count every season and every competition, so the notes say what is counted, not where.
 * The countries are left out when we know none, because a figure of 0 would say that no player
 * came from anywhere. Without a player there is nothing to count, and there are no figures.
 */
export function playerSquadsKeyFigures({
  countries,
  longest,
  players,
  seasons,
  since,
}: {
  countries: number
  longest: number
  players: number
  seasons: number
  since: string
}): KeyFigure[] {
  if (players === 0) {
    return []
  }

  return [
    {
      figure: formatNumber(players),
      label: `${players === 1 ? 'speler' : 'spelers'} sinds ${since}`,
      note: 'in de selectie van een seizoen',
    },
    { figure: formatNumber(seasons), label: seasons === 1 ? 'seizoen' : 'seizoenen', note: 'met een selectie' },
    ...(countries === 0
      ? []
      : [
          {
            figure: formatNumber(countries),
            label: countries === 1 ? 'land' : 'landen',
            note: 'waar de spelers vandaan komen',
          },
        ]),
    {
      figure: formatNumber(longest),
      label: `${longest === 1 ? 'seizoen' : 'seizoenen'}: de langste tijd bij de club`,
      note: 'van één speler',
    },
  ]
}

/**
 * The key figures of the theme page Resultaten: the matches played, how many we won, drew and
 * lost, the points per match and the goal difference, all of the matches of the choice. The
 * points per match are those of `total`, which `points` names: two for a win and 1 for a draw
 * on the page of a season until 1994/95, and 3 and 1 everywhere else, in every match counted,
 * also in the cup. `since` is the first season, for the page with all seasons. Without a played
 * match there is nothing to count, and there are no figures.
 */
export function resultsKeyFigures(
  total: HomeAwayTally,
  choice: CompetitionChoice,
  competitions: Iterable<string>,
  { points = threePoints, since }: { points?: PointsCount; since?: string } = {},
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
      note: `${pointsRule(points)}, ${scope}`,
    },
    {
      figure: signedNumber(total.goalsFor - total.goalsAgainst),
      label: 'doelsaldo',
      note: `${formatNumber(total.goalsFor)} voor en ${formatNumber(total.goalsAgainst)} tegen ${scope}`,
    },
  ]
}

/**
 * The key figures of the theme page Verloop, all of the league of the season: our place, the
 * points and the matches played. The labels of the place and the matches name the league. The
 * three come from our row of the table (`standings`), which counts every match of the league,
 * also one we have no result of, and has the points as they were given: 2 for a win until 1995,
 * less any points taken off. Without a row of ours with a match, they are counted from the
 * results (`total`, of the league `league`), with the points for a win that the season gave,
 * and there is no place. Under the points of a season until 1994/95 stands what they would have
 * been with 3 for a win, less the same points taken off, so that a visitor can put an old
 * season beside a new one. Without both there are no figures.
 */
export function seasonKeyFigures(
  standings: readonly PublicStandingsRow[],
  total: HomeAwayTally,
  league: string,
  { current, season }: { current: boolean; season: string },
): KeyFigure[] {
  const ours = standings.find((row) => row.club === ourClub && row.played > 0)

  if (ours === undefined && total.played === 0) {
    return []
  }

  const name = ours?.competition ?? league
  const scope = `in de ${name}`
  const { drawn, played, won } = ours ?? total
  const count = pointsOfSeason(season)
  const points = ours?.points ?? total.won * count.perWin + total.drawn
  const deducted = ours?.pointsDeducted ?? 0
  const pointsScope =
    count.perWin === 3 ? scope : `Met 3 voor winst: ${formatNumber(won * 3 + drawn - deducted)}, ${scope}`

  return [
    ...(ours === undefined
      ? []
      : [{ figure: `${ours.position}e`, label: `plek ${scope}`, note: current ? 'in de stand' : 'in de eindstand' }]),
    {
      figure: formatNumber(points),
      label: points === 1 ? 'punt' : 'punten',
      note:
        deducted === 0
          ? pointsScope
          : `${pointsScope}, na ${formatNumber(deducted)} ${deducted === 1 ? 'punt' : 'punten'} aftrek`,
    },
    {
      figure: formatNumber(played),
      label: `${played === 1 ? 'wedstrijd' : 'wedstrijden'} ${scope}`,
      note: current ? 'gespeeld dit seizoen' : `gespeeld in ${season}`,
    },
  ]
}
