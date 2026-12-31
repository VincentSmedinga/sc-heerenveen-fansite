import type { MatchBarsPlace, MatchBarsRow, MatchBarsTone } from '@fansite/design-system'

import type { PlayerPage } from './player-page'
import type { PlayedHow, PlayedPart, PlayerSeason, PlayerSeasonFacts } from './player-seasons'

import { type CompetitionChoice, competitionMembers, countsFor } from './competition'
import { resultOf } from './match-result'
import { benchKnownFrom, playedPartOf, playerSeasonsOf } from './player-seasons'

/** A player who scored for us at all has the bars of goals per season (#2747). */
const fewestSeasonGoals = 1

/** The fewest goals with a minute that make the card Wanneer hij scoort (#2608). */
const fewestMinuteGoals = 8

/**
 * The fewest matches with a line-up that make the card Basis of bank worth showing.
 */
const fewestLineupMatches = 5

/** The six quarters of a match, as the labels of the chart and the card. */
export const quarters = ['1–15', '16–30', '31–45', '46–60', '61–75', '76–90'] as const

/** The card Wanneer hij scoort: the goals per quarter, and those that have no minute. */
export type GoalQuarters = {
  /** The goals per quarter, in the order of `quarters`. */
  counts: number[]
  /** All his goals for us, with or without a minute. */
  total: number
  /** The goals that have no minute. */
  unknown: number
}

/**
 * The card Basis of bank: how he played the matches with a line-up, and how many of
 * his matches those are.
 */
export type HowHePlayed = PlayedHow & {
  /** The matches in which he stayed on the bench, from `benchKnownFrom` on (#2689). */
  benched: number
  /** The matches with a line-up in which he played, which the card counts. */
  counted: number
  /** All his matches that we know of, also those of a season with the figures of Wikipedia. */
  played: number
  /** Whether `counted` has matches from before we knew who was on the bench. */
  playedBeforeBench: boolean
}

/**
 * The card Basis of bank, per match (#2008): a row per season, the oldest on top.
 */
export type HowPerMatch = {
  /** How many places every row has: his longest season, and at least `fewestPlaces`. */
  places: number
  rows: MatchBarsRow[]
  /** The matches drawn without a height since we don't know his minutes; left out when none. */
  unknownMinutes?: number
}

/** The card Uitslagen: the matches he was in, won, drawn and lost. */
export type PlayerRecord = { draws: number; losses: number; title: string; wins: number }

/** The card with a bar per season: what it counts and the rows, the oldest season first. */
export type SeasonBars = {
  kind: SeasonBarsKind
  /**
   * A row per season of the player. `value` is `undefined` when we do not know the figure, and
   * `matches` is the number behind it: the matches he played for his goals, and the matches the
   * club played for his matches. A season of matches also has `noLineUp`, those of which we
   * don't know whether he played, and `toPlay`, those still on the programme.
   */
  rows: SeasonBarsRow[]
  title: string
}

/** What the bars of the card per season count. */
export type SeasonBarsKind = 'cleanSheets' | 'goals' | 'played'

/** One season of the card with a bar per season (see `SeasonBars`). */
export type SeasonBarsRow = {
  matches?: number | undefined
  /** The league matches we don't know of, so the season has no `matches`. */
  missingLeague?: undefined | { played: number; unknown: number }
  noLineUp?: number | undefined
  /** The matches with a record that counts, of `matches`. */
  recorded?: number | undefined
  season: string
  toPlay?: number | undefined
  value: number | undefined
}

/** The titles of the cards per season. */
const seasonTitles: Record<SeasonBarsKind, string> = {
  cleanSheets: 'De nul per seizoen',
  goals: 'Doelpunten per seizoen',
  played: 'Wedstrijden per seizoen',
}

/**
 * His goals per quarter of an hour. A goal in added time counts in the quarter before it (its
 * minute is the last of the half), and a goal in extra time, after the 90th minute, falls away.
 * There is no card with fewer than 8 goals that have a minute.
 */
export function goalQuartersOf(seasons: readonly PlayerSeason[]): GoalQuarters | undefined {
  const goals = seasons.flatMap((season) => season.goalMoments)
  const known = goals.filter((goal) => goal.minute !== undefined)

  if (known.length < fewestMinuteGoals) {
    return undefined
  }

  const counts = quarters.map(() => 0)

  for (const { minute } of known) {
    if (minute !== undefined && minute <= 90) {
      const index = Math.min(5, Math.floor((Math.max(1, minute) - 1) / 15))

      counts[index] = (counts[index] ?? 0) + 1
    }
  }

  return { counts, total: goals.length, unknown: goals.length - known.length }
}

/**
 * How he played his matches (#1880): the parts of the matches of the seasons with a line-up
 * (`lineups` and `some-lineups`), and all his matches that we know of, for the line that says
 * how many of them the card counts. A season with the figures of Wikipedia counts only in that
 * line, and only for all competitions: its table doesn't split them. There is no card with
 * fewer than 5 matches with a line-up. The matches on the bench count neither for that limit
 * nor in `counted`.
 */
export function howHePlayedOf(seasons: readonly PlayerSeason[]): HowHePlayed | undefined {
  const how: PlayedHow = { cameOn: 0, sentOff: 0, substituted: 0, whole: 0 }
  let benched = 0
  let played = 0
  let playedBeforeBench = false

  for (const season of seasons) {
    benched += season.benched ?? 0
    played += season.played ?? 0

    if (season.playedHow !== undefined) {
      const { cameOn, sentOff, substituted, whole } = season.playedHow

      playedBeforeBench ||= season.season < benchKnownFrom && cameOn + sentOff + substituted + whole > 0
      how.cameOn += season.playedHow.cameOn
      how.sentOff += season.playedHow.sentOff
      how.substituted += season.playedHow.substituted
      how.whole += season.playedHow.whole
    }
  }

  const counted = how.whole + how.substituted + how.cameOn + how.sentOff

  return counted < fewestLineupMatches ? undefined : { ...how, benched, counted, played, playedBeforeBench }
}

/**
 * The results of the matches he played, from the line-ups (in the line-up or came on, as the
 * table Per seizoen counts them). A match decided on penalties is a win or a loss
 * (`resultOf`). A player without a line-up has no card.
 */
export function playerRecordOf(seasons: readonly PlayerSeason[], goalkeeper: boolean): PlayerRecord | undefined {
  const matches = seasons.flatMap((season) => season.lineupMatches)

  if (matches.length === 0) {
    return undefined
  }

  const results = matches.map((match) => resultOf(match))
  const count = (wanted: string) => results.filter((result) => result === wanted).length

  return {
    draws: count('draw'),
    losses: count('loss'),
    title: goalkeeper ? 'Uitslagen met hem in het doel' : 'Uitslagen met hem in het veld',
    wins: count('win'),
  }
}

/**
 * The matches behind the number of a season, when we know them. With only part of the
 * line-ups, the goals count every match and the matches played do not: "6 in 5 wedstrijden".
 */
const matchesBehind = ({ played, source }: PlayerSeason, kind: SeasonBarsKind) =>
  kind === 'goals' && source === 'some-lineups' ? {} : { matches: played }

/**
 * The matches of the club behind his matches of a season (#2784). A match without a record
 * that counts is one of which we don't know whether he played, unless his number, from the
 * table of Wikipedia, has it. A season of which we don't know every league match has none.
 */
function clubBehind({ club }: PlayerSeason, value: number): Omit<SeasonBarsRow, 'season' | 'value'> {
  if (club === undefined) {
    return {}
  }
  if (club.missingLeague !== undefined) {
    return { missingLeague: club.missingLeague }
  }

  const { absent, played, recorded, toPlay } = club

  return { matches: played, noLineUp: Math.max(0, played - value - absent), recorded, toPlay }
}

/**
 * Whether we cannot say if he played: he is in none of the line-ups we have, and we miss some.
 */
export const playedUnknown = ({ played, source }: PlayerSeason) => played === 0 && source === 'some-lineups'

/**
 * The bars per season, a row for every season of the player, the oldest first. An attacker, a
 * midfielder and a player without a line get his goals, from the first goal for us (#2747). A
 * defender gets the matches he played (as the table Per seizoen counts them) and a goalkeeper
 * the clean sheets, from one season with a figure on (#2608). A season without a figure has no
 * value, and a season in which a goalkeeper did not play counts as 0. With only part of the
 * line-ups, a season without a match of his in them is not known (`playedUnknown`).
 */
export function seasonBarsOf(seasons: readonly PlayerSeason[], line: PlayerPage['line']): SeasonBars | undefined {
  const kind: SeasonBarsKind = line === 'verdediger' ? 'played' : line === 'doelman' ? 'cleanSheets' : 'goals'
  const rows = [...seasons].reverse().map((season) => {
    if (kind !== 'goals' && playedUnknown(season)) {
      return { season: season.season, value: undefined }
    }
    // He did not play: no clean sheet, also in a season we have no line-ups of. "0 / 0" says
    // nothing, so the row has no matches behind it.
    if (kind === 'cleanSheets' && season.played === 0) {
      return { season: season.season, value: 0 }
    }

    const value = season[kind]

    if (value === undefined) {
      return { season: season.season, value }
    }

    return {
      ...(kind === 'played' ? clubBehind(season, value) : matchesBehind(season, kind)),
      season: season.season,
      value,
    }
  })
  const enough =
    kind === 'goals'
      ? rows.reduce((total, { value }) => total + (value ?? 0), 0) >= fewestSeasonGoals
      : rows.some(({ value }) => value !== undefined)

  return enough ? { kind, rows, title: seasonTitles[kind] } : undefined
}

/** The tone of `MatchBars` for each part of `PlayedHow`, the colours of the `SplitBar`. */
export const playedTones: Record<PlayedPart, MatchBarsTone> = {
  cameOn: 'came-on',
  sentOff: 'sent-off',
  substituted: 'substituted',
  whole: 'whole',
}

/**
 * The fewest places of a row, so a short or a current season doesn't get fat bars: a season of
 * the league for all matches and the league, and 12 for the play-offs, the cup and Europe, so
 * a bar is at most about three times as wide as in a row of 34.
 */
const fewestPlaces = (choice: CompetitionChoice) => (choice === 'all' || choice === 'league' ? 34 : 12)

/**
 * The rows of the card Basis of bank (#2008), a row per season, the oldest on top,
 * with a place per played match of the club in the competitions of the choice, by day. A match
 * whose record counts is a bar when he was on the pitch, as high as his minutes
 * against the length of the match (90, or 120 with extra time), in the tone of the part he
 * counts for in `PlayedHow`; else it is `not-played`, the bench and not in the squad alike. A
 * match without such a record is `no-line-up`. A season whose figures don't come from the
 * line-ups (`wikipedia` or `none`) has the text "geen opstellingen", only after a season with
 * places. A season without a match of the club in the choice has no row. There are no rows
 * without a season with places.
 */
export function howPerMatchOf(facts: PlayerSeasonFacts, choice: CompetitionChoice): HowPerMatch | undefined {
  const seasons = [...playerSeasonsOf(facts, competitionMembers(choice))].reverse()
  const clubMatches = (facts.clubMatches ?? [])
    .filter(({ competition }) => countsFor(competition, choice))
    .sort((first, second) => first.matchDate.localeCompare(second.matchDate) || first.id - second.id)
  const onPitch = new Map(
    facts.appearances
      .filter(({ cameOn, starter }) => starter || cameOn)
      .map((appearance) => [appearance.match.id, appearance]),
  )
  const minutes = new Map(facts.minutes.map((row) => [row.matchId, row.minutes]))
  const rows: MatchBarsRow[] = []

  for (const season of seasons) {
    const inSeason = clubMatches.filter((match) => match.season === season.season)

    if (inSeason.length === 0) {
      continue
    }
    if (season.playedHow === undefined) {
      if (rows.length > 0) {
        rows.push({ label: season.season, text: 'geen opstellingen' })
      }

      continue
    }

    const places = inSeason.map((match): MatchBarsPlace => {
      const appearance = onPitch.get(match.id)

      if (!match.counted) {
        return 'no-line-up'
      }
      if (appearance === undefined) {
        return 'not-played'
      }

      const part = playedPartOf(appearance)
      const length = match.extraTime ? 120 : 90

      // A row without minutes is a match whose minutes we don't know: never a bar of nought.
      const played = minutes.has(match.id) ? minutes.get(match.id) : 0
      const height = part === 'whole' ? 1 : played === undefined ? null : played / length

      return { height, tone: playedTones[part] }
    })

    rows.push({ label: season.season, places })
  }

  if (rows.length === 0) {
    return undefined
  }

  const drawn = new Set(seasons.filter((season) => season.playedHow !== undefined).map((season) => season.season))
  const unknownMinutes = facts.minutes.filter(
    (row) => row.minutes === undefined && drawn.has(row.season) && countsFor(row.competition, choice),
  ).length

  return {
    places: Math.max(fewestPlaces(choice), ...rows.map((row) => ('places' in row ? row.places.length : 0))),
    rows,
    ...(unknownMinutes === 0 ? {} : { unknownMinutes }),
  }
}
