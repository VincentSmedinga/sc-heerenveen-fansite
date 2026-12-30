// The fact sheet of a player (#2434): everything an introduction may say about him, and nothing
// else. The figures come from the code of his page (`player-seasons.ts` and
// `player-against.ts`), and only those that are complete are on it (#2444). The fixed football
// facts of `player-fixed-facts.json` are on it too. It has no full date of birth and no age.
// For a player of the current squad it has no figure that still grows (#2506).
import type { Database } from '@fansite/db/client'
import type { Competition } from '@fansite/db/schema'

import { listClubStandings } from '@fansite/db/queries'
import { seasonOf } from '@fansite/db/season'
import { countryName } from '@fansite/design-system/countries'
import { homeFirst } from '@fansite/design-system/score'
import { createHash } from 'node:crypto'

import type { PlayerFixedFacts } from './player-fixed-facts'
import type { PlayerPage } from './player-page'

import { type AgainstMatch, againstNewestFirst, readAgainstMatches } from './player-against'
import { readBiographyHints } from './player-hints'
import { findPlayerPage } from './player-page'
import {
  everyRecord,
  everyScorer,
  type PlayerSeason,
  type PlayerSeasonFacts,
  playerSeasonsOf,
  readPlayerSeasonFacts,
} from './player-seasons'

/** Our name on a fact sheet. */
export const club = 'sc Heerenveen'

export type FactSheet = {
  /** The matches against us in which he played for another club or scored. */
  against: readonly (SheetMatch & { club: string; goals: readonly string[]; minutes?: number })[]
  /** Whether we have the record of every match of his seasons. */
  allRecords: boolean
  /** Whether we know the maker of every goal of ours in his seasons. */
  allScorers: boolean
  birthPlace?: string
  birthYear?: number
  country?: string
  countryCode?: string
  deathYear?: number
  /** Fixed football facts from our archive (#2444) or from hints (#2507). */
  fixedFacts?: PlayerFixedFacts
  line?: string
  /** Our matches in which we know he was on the pitch or scored. */
  matches: readonly (SheetMatch & {
    assists: number
    /** His goals, by the minute such as `88` or `90+2`; `?` when we do not know it. */
    goals: readonly string[]
    start?: 'basis' | 'invaller'
  })[]
  name: string
  /**
   * The season still being played, for a player of the current squad (#2506): its figures and
   * the totals are not on the sheet, for they change with the next match.
   */
  runningSeason?: string
  seasons: readonly (SheetFigures & {
    /** Where we ended in the league, for a season that is over (#2553). */
    finish?: { competition: string; position: number }
    /** The matches of the season without a record: the figures can miss them. */
    missingRecords: number
    season: string
    shirtNumber?: number
    /** Where the figures come from (`SeasonSource`). */
    source: PlayerSeason['source']
  })[]
  totals: SheetFigures & { seasons?: number }
}

/**
 * The figures of a season or of all seasons. A figure we do not have completely is left out:
 * the goals without the maker of every goal of ours, the others without every record. Assists
 * are never here, for we can't know that we have them all.
 */
export type SheetFigures = {
  cleanSheets?: number
  conceded?: number
  goals?: number
  matches?: number
  red?: number
  starts?: number
  yellow?: number
}

/** A match with the home club first, as every score on the site is. */
export type SheetMatch = {
  away: string
  competition: Competition | string
  date: string
  home: string
  /** The shoot-out, such as `5–4`, the home club first. */
  penalties?: string
  round: string
  /** The score, such as `3–1`, the home club first. */
  score: string
}

const figureNames = [
  ['cleanSheets', 'cleanSheets'],
  ['conceded', 'conceded'],
  ['goals', 'goals'],
  ['matches', 'played'],
  ['red', 'red'],
  ['starts', 'started'],
  ['yellow', 'yellow'],
] as const

const minuteText = (minute: null | number | undefined, stoppage: null | number | undefined) =>
  minute === null || minute === undefined ? '?' : `${minute}${stoppage ? `+${stoppage}` : ''}`

/** Our row in the league table of a season, of which the sheet takes the place. */
export type SheetStanding = { competition: string; position: number; season: string }

/**
 * The fact sheet of the readings of a player, without the database. `standings` are our rows
 * in the league tables; the table of the season of `now` and later is not final, so it is left
 * out.
 */
export function factSheetOf(
  page: PlayerPage,
  facts: PlayerSeasonFacts,
  against: readonly AgainstMatch[],
  standings: readonly SheetStanding[] = [],
  now = new Date(),
): FactSheet {
  const seasons = playerSeasonsOf(facts).reverse()
  const figures = (pick: (key: (typeof figureNames)[number][1]) => number | undefined): SheetFigures =>
    Object.fromEntries(
      figureNames.flatMap(([name, key]) => {
        const value = pick(key)

        return value === undefined ? [] : [[name, value]]
      }),
    )
  const country = page.country === undefined ? undefined : countryName(page.country)
  const countsOf = (season: string) => facts.matchCounts.find((row) => row.season === season)
  // A season of which we know no match has not every record or scorer either.
  const allRecords = seasons.length > 0 && seasons.every(({ season }) => everyRecord(countsOf(season)))
  const allScorers = seasons.length > 0 && seasons.every(({ season }) => everyScorer(countsOf(season)))
  /** The figure of a season, when it is complete. */
  const complete = (season: PlayerSeason, key: (typeof figureNames)[number][1]) => {
    if (key === 'goals') {
      // With the maker of every goal known, no goal of his means that he did not score.
      return everyScorer(countsOf(season.season)) ? season.goalMoments.length : undefined
    }

    return everyRecord(countsOf(season.season)) ? season[key] : undefined
  }

  const finishOf = (season: string) => {
    const row = season < seasonOf(now) ? standings.find((standing) => standing.season === season) : undefined

    return row === undefined ? {} : { finish: { competition: row.competition, position: row.position } }
  }

  // The newest season is the running one for a player of the current squad: its row is in
  // `players`, or the page would not call him part of it.
  const running = page.inSquadNow === true ? seasons.at(-1)?.season : undefined

  return {
    against: [...(againstNewestFirst(against) ?? [])].reverse().map((match) => ({
      ...sheetMatch(match, match.day, match.club),
      club: match.club,
      goals: match.goals.map((goal) => minuteText(goal.minute, goal.stoppageMinutes)),
      ...(match.minutes === undefined ? {} : { minutes: match.minutes }),
    })),
    allRecords,
    allScorers,
    // For someone born more than a hundred years ago the page shows the year only.
    ...(page.birthPlace === undefined || page.bornLongAgo ? {} : { birthPlace: page.birthPlace }),
    ...(page.birthYear === undefined ? {} : { birthYear: Number(page.birthYear) }),
    ...(country === undefined ? {} : { country }),
    ...(page.country === undefined ? {} : { countryCode: page.country.toUpperCase() }),
    ...(page.deathYear === undefined ? {} : { deathYear: Number(page.deathYear) }),
    ...(page.fixedFacts === undefined ? {} : { fixedFacts: page.fixedFacts }),
    ...(page.line === undefined ? {} : { line: page.line }),
    matches: ourMatches(facts),
    name: page.name,
    ...(running === undefined ? {} : { runningSeason: running }),
    seasons: seasons.map((season) => ({
      ...(season.season === running ? {} : figures((key) => complete(season, key))),
      ...finishOf(season.season),
      missingRecords: Math.max(season.matchesInSeason - season.recordedMatches, 0),
      season: season.season,
      ...(season.shirtNumber === undefined ? {} : { shirtNumber: season.shirtNumber }),
      source: season.source,
    })),
    totals:
      running === undefined
        ? { ...figures((key) => totalOf(seasons.map((season) => complete(season, key)))), seasons: seasons.length }
        : {},
  }
}

/** The match as the sheet names it, from our side of the score. */
export function sheetMatch(
  match: {
    competition: string
    goalsAgainst: number
    goalsFor: number
    home: boolean
    penaltiesAgainst?: null | number | undefined
    penaltiesFor?: null | number | undefined
    round: string
  },
  date: string,
  opponent: string,
): SheetMatch {
  const [home, away] = homeFirst(match.home, club, opponent)
  const { penaltiesAgainst, penaltiesFor } = match

  return {
    away,
    competition: match.competition,
    date,
    home,
    ...(typeof penaltiesFor === 'number' && typeof penaltiesAgainst === 'number'
      ? { penalties: homeFirst(match.home, penaltiesFor, penaltiesAgainst).join('–') }
      : {}),
    round: match.round,
    score: homeFirst(match.home, match.goalsFor, match.goalsAgainst).join('–'),
  }
}

/** Our matches of the player, the first first: from the line-ups and from his goals. */
function ourMatches(facts: PlayerSeasonFacts): FactSheet['matches'] {
  type Row = { goals: { minute: string; order: number }[]; start?: 'basis' | 'invaller' }
  const rows = new Map<number, Row & { match: PlayerSeasonFacts['goals'][number]['match'] }>()
  const rowOf = (match: PlayerSeasonFacts['goals'][number]['match']) => {
    const row = rows.get(match.id) ?? { goals: [], match }

    rows.set(match.id, row)

    return row
  }

  for (const { cameOn, match, starter } of facts.appearances) {
    if (starter || cameOn) {
      rowOf(match).start = starter ? 'basis' : 'invaller'
    }
  }
  for (const { match, minute, stoppage } of facts.goals) {
    rowOf(match).goals.push({ minute: minuteText(minute, stoppage), order: (minute ?? 999) * 100 + (stoppage ?? 0) })
  }

  return [...rows.values()]
    .sort((a, b) => a.match.matchDate.localeCompare(b.match.matchDate) || a.match.id - b.match.id)
    .map(({ goals, match, start }) => ({
      ...sheetMatch(match, match.matchDate, match.opponent),
      assists: facts.assists.filter((assist) => assist.matchId === match.id).length,
      goals: goals.sort((a, b) => a.order - b.order).map((goal) => goal.minute),
      ...(start === undefined ? {} : { start }),
    }))
}

/** The sum of a figure over all the seasons, or undefined when one of them has none. */
function totalOf(values: readonly (number | undefined)[]) {
  return values.length === 0 || values.includes(undefined)
    ? undefined
    : values.reduce<number>((total, value) => total + (value ?? 0), 0)
}

/** The keys of every object in the same order, so the order in the code changes no hash. */
const sorted = (_key: string, value: unknown) =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
    ? Object.fromEntries(Object.entries(value).sort(([a], [b]) => (a < b ? -1 : 1)))
    : value

/**
 * The fingerprint of a fact sheet and the hints of the editors (#2507), which the text is kept
 * with. Without hints it is that of the sheet alone, as it was before there were hints.
 */
export const factsHashOf = (sheet: FactSheet, hints: readonly string[] = []) =>
  createHash('sha256')
    .update(JSON.stringify(hints.length === 0 ? sheet : { ...sheet, hints }, sorted))
    .digest('hex')

/** Reads the fact sheet of the player at a slug, of now or old, or undefined for nobody. */
export async function readFactSheet(db: Database, slug: string): Promise<FactSheet | undefined> {
  return (await readSheetAndHints(db, slug))?.sheet
}

/**
 * The fact sheet of a player with the hints of the editors (#2507) beside it: they are no
 * facts, so they are never on the sheet and the check never allows a number or a name for them.
 */
export async function readSheetAndHints(
  db: Database,
  slug: string,
): Promise<undefined | { hints: string[]; personId: number; sheet: FactSheet }> {
  let loaded = await findPlayerPage(slug, db)

  if (loaded.kind === 'moved') {
    loaded = await findPlayerPage(loaded.slug, db)
  }
  if (loaded.kind !== 'found') {
    return undefined
  }

  const { page } = loaded

  const sheet = factSheetOf(
    page,
    await readPlayerSeasonFacts(page.personId, db),
    await readAgainstMatches(page.personId, db),
    await listClubStandings(db, club),
  )

  return { hints: await readBiographyHints(db, page.personId), personId: page.personId, sheet }
}
