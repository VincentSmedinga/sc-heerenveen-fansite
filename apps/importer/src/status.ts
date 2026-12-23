import type { Database } from '@fansite/db/client'
import type { MatchImport, WikipediaPage } from '@fansite/db/schema'
import type { SeasonCoverage } from '@fansite/db/season-coverage'

import { opponentNamesToSearch } from '@fansite/db/opponent-persons'
import { countPersonData, countPersonNames, playerListReadAt, playerListReport } from '@fansite/db/persons'
import {
  clubs,
  clubSquadImports,
  feeds,
  importRuns,
  matchAppearances,
  matches,
  matchGoals,
  matchImports,
  matchPageKinds,
  matchPenaltyMisses,
  matchReports,
  players,
  sources,
  squadCompleteness,
  squadImports,
  wikipediaPages,
} from '@fansite/db/schema'
import { seasonOf } from '@fansite/db/season'
import { readSeasonCoverage, seasonCoverageColumns } from '@fansite/db/season-coverage'
import { and, asc, desc, eq, inArray, isNull, sql } from 'drizzle-orm'

import type { ImportOptions } from './import-feeds.ts'

import { connect } from './connect.ts'
import { describeWaitingChange, keptRemovals } from './import-changes.ts'
import { isUnhealthy } from './import-matches.ts'
import { isGoalOfOurPlayer } from './link-players.ts'
import { waitingChanges } from './match-changes.ts'
import { opponentGoalReport } from './old-site-opponent-goals.ts'
import { doublePlayers, similarPersons } from './person-pages.ts'
import { unhealthyAfter } from './run-log.ts'
import { searchedBefore } from './search-opponent-persons.ts'
import { formatTime, printable } from './text.ts'

/**
 * The lines of the coverage table (`seasonCoverageColumns`): a legend with a line for each
 * column, then the headers and a line for each season. It is padded text for a font of a
 * fixed width: each column is as wide as its widest value, header included, with two spaces
 * between the columns, so every line of the table is as long as the others.
 */
export function coverageTable(rows: SeasonCoverage[]): string[] {
  const headerWidth = Math.max(...seasonCoverageColumns.map((column) => column.header.length))
  const legend = seasonCoverageColumns.map((column) => `${column.header.padEnd(headerWidth)}  ${column.meaning}`)
  const table = [
    seasonCoverageColumns.map((column) => column.header),
    ...rows.map((row) => seasonCoverageColumns.map((column) => column.cell(row))),
  ]
  const widths = seasonCoverageColumns.map((_, index) => Math.max(...table.map((cells) => cells[index]?.length ?? 0)))
  const line = (cells: string[]) =>
    cells
      .map((cell, index) =>
        seasonCoverageColumns[index]?.align === 'right'
          ? cell.padStart(widths[index] ?? 0)
          : cell.padEnd(widths[index] ?? 0),
      )
      .join('  ')

  return [...legend, ...table.map(line)]
}

/**
 * Shows the health of each feed of the sources that are switched on: the source, the address,
 * the last run that succeeded, the failed runs in a row, the last error and whether the feed
 * is healthy. Above it is the last run, so you can see that cron starts the import. After the
 * feeds comes the health of the match import and of the squad import for the current season,
 * in the same words, each with the Wikipedia pages it read, and the changes of a match that
 * wait for a decision. It only reads, and changes nothing in the database.
 *
 * Returns the exit code: 1 when a feed or one of the two Wikipedia imports is unhealthy, so a
 * check can tell.
 */
export async function showStatus(
  databaseUrl: string,
  { clock = () => new Date(), write = console.log }: Pick<ImportOptions, 'clock' | 'write'> = {},
): Promise<number> {
  const { close, db } = connect(databaseUrl)

  try {
    const [lastRun] = await db
      .select()
      .from(importRuns)
      .where(eq(importRuns.lockTaken, false))
      .orderBy(desc(importRuns.id))
      .limit(1)
    const rows = await db
      .select({
        failuresInARow: feeds.failuresInARow,
        lastError: feeds.lastError,
        lastErrorAt: feeds.lastErrorAt,
        lastSuccessAt: feeds.lastSuccessAt,
        retryAt: feeds.retryAt,
        source: sources.name,
        url: feeds.url,
      })
      .from(feeds)
      .innerJoin(sources, eq(sources.id, feeds.sourceId))
      .where(eq(sources.enabled, true))
      .orderBy(asc(feeds.id))

    if (lastRun === undefined) {
      write('Last run: none yet')
    } else {
      const end = lastRun.finishedAt === null ? 'not finished' : `finished ${formatTime(lastRun.finishedAt)}`

      write(`Last run: started ${formatTime(lastRun.startedAt)}, ${end}`)
    }

    const now = clock()
    let unhealthy = 0

    if (rows.length === 0) {
      write('There are no feeds: no source that is switched on has a feed. See `pnpm db:seed`.')
    }

    for (const row of rows) {
      const healthy = row.failuresInARow < unhealthyAfter

      if (!healthy) {
        unhealthy++
      }

      write('')
      write(`${row.source}: ${healthy ? 'healthy' : 'unhealthy'}`)
      write(`  feed: ${row.url}`)
      write(`  last success: ${row.lastSuccessAt === null ? 'never' : formatTime(row.lastSuccessAt)}`)
      write(`  failed runs in a row: ${row.failuresInARow}`)
      write(`  last error: ${row.lastErrorAt === null ? 'none' : `${formatTime(row.lastErrorAt)}, ${row.lastError}`}`)

      if (row.retryAt !== null && row.retryAt > now) {
        write(`  next try from: ${formatTime(row.retryAt)}`)
      }
    }

    if (rows.length > 0) {
      write('')
      write(`Unhealthy feeds: ${unhealthy} of ${rows.length}`)
    }

    const matchesUnhealthy = await showMatchStatus(db, now, write)
    const squadUnhealthy = await showSquadStatus(db, now, write)

    await showClubSquadStatus(db, now, write)
    await showOpponentNames(db, now, write)
    await showCompleteness(db, now, write)
    await showSimilarPersons(db, write)
    await showPlayerList(db, write)
    await showDoublePlayers(db, write)
    await showPlayersWithoutPerson(db, write)
    await showOpponentGoalsWithoutPerson(db, write)
    await showPenaltyMisses(db, write)
    await showPersonData(db, write)
    await showOpponentGoals(db, write)
    await showFormations(db, write)
    await showWaitingChanges(db, now, write)
    await showCoverage(db, now, write)

    return matchesUnhealthy || squadUnhealthy || unhealthy > 0 ? 1 : 0
  } finally {
    await close()
  }
}

/**
 * Shows the health of the import of the squads of the clubs we meet (#1541): one line with the
 * number of clubs, and the usual lines for each club that is unhealthy, so a club that keeps
 * failing stands out. It is information and no failure of the status: an article without a
 * selection is common.
 */
async function showClubSquadStatus(db: Database, now: Date, write: (line: string) => void): Promise<void> {
  const rows = await db
    .select({ health: clubSquadImports, name: clubs.name })
    .from(clubSquadImports)
    .innerJoin(clubs, eq(clubs.id, clubSquadImports.clubId))
    .orderBy(asc(clubs.name))
  const unhealthy = rows.filter((row) => isUnhealthy(row.health))

  if (rows.length === 0) {
    return
  }

  write('')
  write(`Club squads: ${rows.length} ${rows.length === 1 ? 'club' : 'clubs'} read, ${unhealthy.length} unhealthy`)

  for (const row of unhealthy) {
    showImportStatus(`Club squad ${printable(row.name)} (Wikipedia)`, { ...row.health, season: '' }, [], now, write)
  }
}

/**
 * Shows the chance that the list of players of the current season is the whole squad, with its
 * level. A season whose source is the table of the selection and whose chance is below `bijna`
 * is a warning: that table holds everyone, so the reader is missing something. It is
 * information and no fault, so it does not change the exit code. Earlier seasons are not shown.
 */
async function showCompleteness(db: Database, now: Date, write: (line: string) => void): Promise<void> {
  const season = seasonOf(now)
  const [row] = await db.select().from(squadCompleteness).where(eq(squadCompleteness.season, season))

  write('')

  if (row === undefined) {
    write(`Completeness of the squad ${season}: not calculated yet`)

    return
  }

  write(
    `Completeness of the squad ${season}: ${row.probability}% ${row.level}, ${row.playerCount} players, best source ${row.bestSource}, calculated ${formatTime(row.calculatedAt)}`,
  )
  if (row.bestSource === 'selectie' && (row.level === 'onbekend' || row.level === 'weinig' || row.level === 'deels')) {
    const failed = row.checks.filter((check) => check.outcome === 'failed').map((check) => check.detail)

    write(
      `  warning: the table of the selection should hold the whole squad, but the chance is ${row.level}${failed.length === 0 ? '' : `: ${printable(failed.join('; '))}`}`,
    )
  }
}

/**
 * Shows what we have of each season since 1990/91 (`readSeasonCoverage`): a line for each
 * season, with a legend above it, so the summary of a run stays readable. It is information
 * and no fault.
 */
async function showCoverage(db: Database, now: Date, write: (line: string) => void): Promise<void> {
  write('')
  write('Coverage per season:')
  for (const line of coverageTable(await readSeasonCoverage(db, now))) {
    write(`  ${line}`)
  }
}

/** Names each player twice in a season that was not merged, and why. No line when none. */
async function showDoublePlayers(db: Database, write: (line: string) => void): Promise<void> {
  for (const { name, reason, season } of await doublePlayers(db)) {
    write(`Player twice: ${printable(name)} (${season}), not merged because ${reason}`)
  }
}

/**
 * Shows, for each season with a match report that has a line-up of ours, how many such reports
 * there are and how many of them have a formation for sc Heerenveen and for the opponent. The
 * newest season comes first. It is information and no fault.
 */
async function showFormations(db: Database, write: (line: string) => void): Promise<void> {
  const rows = await db
    .select({
      formationOpponent: matchReports.formationOpponent,
      formationOurs: matchReports.formationOurs,
      season: matches.season,
    })
    .from(matchReports)
    .innerJoin(matches, eq(matches.id, matchReports.matchId))
    .where(
      sql`exists (select 1 from ${matchAppearances} where ${matchAppearances.matchId} = ${matchReports.matchId} and ${matchAppearances.ours} = true and ${matchAppearances.starter} = true)`,
    )
  const seasons = new Map<string, { opponent: number; ours: number; reports: number }>()

  for (const row of rows) {
    const counts = seasons.get(row.season) ?? { opponent: 0, ours: 0, reports: 0 }

    counts.reports++
    counts.ours += row.formationOurs === null ? 0 : 1
    counts.opponent += row.formationOpponent === null ? 0 : 1
    seasons.set(row.season, counts)
  }

  if (seasons.size === 0) {
    write('Formations of match reports: no report has a line-up yet')

    return
  }

  write('Formations of match reports, by season, of the reports with a line-up:')
  for (const [season, counts] of [...seasons].sort((a, b) => b[0].localeCompare(a[0]))) {
    write(
      `  ${season}: ${counts.reports} with a line-up, ${counts.ours} with a formation for us, ${counts.opponent} for the opponent`,
    )
  }
}

/** The health of one import from Wikipedia, in the words of a feed. True when unhealthy. */
function showImportStatus(
  head: string,
  health: MatchImport | undefined,
  pages: WikipediaPage[],
  now: Date,
  write: (line: string) => void,
): boolean {
  write('')

  if (health === undefined) {
    write(`${head}: not read yet`)

    return false
  }

  const unhealthy = isUnhealthy(health)

  write(`${head}: ${unhealthy ? 'unhealthy' : 'healthy'}`)
  write(`  last success: ${health.lastSuccessAt === null ? 'never' : formatTime(health.lastSuccessAt)}`)
  write(`  last outcome: ${health.lastOutcome}`)
  write(`  failed runs in a row: ${health.failuresInARow}`)
  write(
    `  last error: ${health.lastErrorAt === null ? 'none' : `${formatTime(health.lastErrorAt)}, ${health.lastError}`}`,
  )
  write(
    `  last warning: ${health.lastWarningAt === null ? 'none' : `${formatTime(health.lastWarningAt)}, ${health.lastWarning}`}`,
  )

  if (health.retryAt !== null && health.retryAt > now) {
    write(`  next try from: ${formatTime(health.retryAt)}`)
  }
  for (const page of pages) {
    write(`  page: ${page.title}, version ${page.version ?? 'unknown'}, read ${formatTime(page.readAt)}`)
  }

  return unhealthy
}

/**
 * Shows the health of the match import for the current season. Returns true when it is
 * unhealthy.
 */
async function showMatchStatus(db: Database, now: Date, write: (line: string) => void): Promise<boolean> {
  const season = seasonOf(now)
  const [health] = await db.select().from(matchImports).where(eq(matchImports.season, season))
  const pages = await db
    .select()
    .from(wikipediaPages)
    .where(and(eq(wikipediaPages.season, season), inArray(wikipediaPages.kind, matchPageKinds)))
    .orderBy(asc(wikipediaPages.title))

  const unhealthy = showImportStatus(`Matches ${season} (Wikipedia)`, health, pages, now, write)

  if (health !== undefined) {
    await showUnlinkedGoals(db, season, write)
  }

  return unhealthy
}

/**
 * Shows the goals against us in the old seasons that got a person (#1054): by season how many
 * did and how many have a name that fits more than one person, then each linked name with the
 * seasons it scored against us and played for us, for the owner to read in one go. A namesake
 * goes in `opponentGoalNamesakes`. It is information and no fault.
 */
async function showOpponentGoals(db: Database, write: (line: string) => void): Promise<void> {
  const report = await opponentGoalReport(db)

  if (report.seasons.length === 0) {
    return
  }

  write('Goals against us linked to a person (old seasons):')
  for (const { ambiguous, linked, season } of report.seasons) {
    write(`  ${season}: ${linked} linked, ${ambiguous} with a name that fits more than one person`)
  }
  for (const { against, for: forUs, name } of report.names) {
    write(`  ${printable(name)}: against us ${against.join(', ')}; for us ${forUs.join(', ') || 'none'}`)
  }
}

/**
 * Names each season that has goals of an opponent without a person, as "N of M" (#918): how
 * many have the page of the scorer (the importer links those as soon as a person has the page),
 * how many only a surname, and how many another name without a page. An own goal is no goal of
 * the opponent. No line for a season where every goal has a person.
 */
async function showOpponentGoalsWithoutPerson(db: Database, write: (line: string) => void): Promise<void> {
  const rows = await db
    .select({
      page: sql<number>`sum(${matchGoals.personId} is null and ${matchGoals.wikipediaPage} is not null)`,
      season: matches.season,
      surname: sql<number>`sum(${matchGoals.personId} is null and ${matchGoals.wikipediaPage} is null and ${matchGoals.sourceName} not like '% %')`,
      total: sql<number>`count(*)`,
      without: sql<number>`sum(${matchGoals.personId} is null)`,
    })
    .from(matchGoals)
    .innerJoin(matches, eq(matches.id, matchGoals.matchId))
    .where(and(eq(matchGoals.ours, false), eq(matchGoals.ownGoal, false)))
    .groupBy(matches.season)
    .orderBy(desc(matches.season))

  for (const { page, season, surname, total, without } of rows) {
    if (Number(without) > 0) {
      write(
        `Opponent goals without a person ${season}: ${Number(without)} of ${Number(total)}: ${Number(page)} with a page, ` +
          `${Number(surname)} with a surname only, ${Number(without) - Number(page) - Number(surname)} with another name and no page`,
      )
    }
  }
}

/**
 * Shows how many names of players of opponents the importer has not looked for on Wikipedia
 * yet (#1678). It is information and no fault.
 */
async function showOpponentNames(db: Database, now: Date, write: (line: string) => void): Promise<void> {
  const { notSearched } = await opponentNamesToSearch(db, { limit: 0, searchedBefore: searchedBefore(now) })

  write('')
  write(`Opponents' names not searched on Wikipedia yet: ${notSearched}`)
}

/**
 * Names each season that has missed penalties of Wikipedia (#408): how many, how many are ours,
 * and how many have no person yet (the page of the player names nobody, or has none). No line
 * for a season without one.
 */
async function showPenaltyMisses(db: Database, write: (line: string) => void): Promise<void> {
  const rows = await db
    .select({
      ours: sql<number>`sum(${matchPenaltyMisses.ours})`,
      season: matches.season,
      total: sql<number>`count(*)`,
      without: sql<number>`sum(${matchPenaltyMisses.personId} is null)`,
    })
    .from(matchPenaltyMisses)
    .innerJoin(matches, eq(matches.id, matchPenaltyMisses.matchId))
    .groupBy(matches.season)
    .orderBy(desc(matches.season))

  for (const { ours, season, total, without } of rows) {
    write(
      `Missed penalties ${season}: ${Number(total)}, ${Number(ours)} of ours and ${Number(total) - Number(ours)} of the opponent, ` +
        `${Number(without)} without a person`,
    )
  }
}

/**
 * Shows how many persons the importer has read from Wikidata, and what they have: the Q-number,
 * a birth date, a nationality, a line and a country, by where the line and the country came
 * from. It is information and no fault.
 */
async function showPersonData(db: Database, write: (line: string) => void): Promise<void> {
  const counts = await countPersonData(db)
  const { countries } = counts

  write(`Persons from Wikidata: ${counts.read} of ${counts.total} read, ${counts.total - counts.read} to go`)
  write(
    `  with a Q-number: ${counts.wikidataId}, with a birth date: ${counts.birthDate}, with a nationality: ${counts.nationality}`,
  )
  write(
    `  line: ${counts.lines.wikidata} from Wikidata, ${counts.lines['old-site']} from the old fansite, ${counts.lines.squad} from the squad, ${counts.lines.manual} set by hand, ${counts.noLine} without`,
  )
  write(
    `  persons per line: ${counts.byLine.doelman} doelman, ${counts.byLine.verdediger} verdediger, ${counts.byLine.middenvelder} middenvelder, ${counts.byLine.aanvaller} aanvaller`,
  )
  write(
    `  country: ${countries.wikidata} from Wikidata (first nationality), ${countries['wikidata-sport']} from the country he plays for, ${countries['wikidata-birth']} from the country of birth, ${countries.manual} set by hand, ${countries.list} from the list of players, ${countries['old-site']} from the old fansite, ${countries.squad} from the squad, ${counts.noCountry} without`,
  )
}

/**
 * Shows what the list of players of sc Heerenveen says about our persons (issue 1028): the
 * persons that are not on it, the titles on it that are no person of ours, and the titles that
 * differ only in a sign. It is information and no fault: nothing is made, changed or merged.
 */
async function showPlayerList(db: Database, write: (line: string) => void): Promise<void> {
  const report = await playerListReport(db)
  const readAt = await playerListReadAt(db)

  if (readAt === null) {
    write('Player list: not read yet')

    return
  }

  const first = (titles: readonly string[]) =>
    titles.length === 0 ? '' : ` (${printable(titles.slice(0, 5).join(', '))}${titles.length > 5 ? ', …' : ''})`

  write(`Player list: ${report.read} titles, read ${formatTime(readAt)}`)
  write(`  persons not on the list: ${report.notOnList.length}${first(report.notOnList)}`)
  write(`  titles on the list that are no person of ours: ${report.notOurs.length}${first(report.notOurs)}`)
  write(
    `  titles that differ in a sign: ${report.spelling.length}${first(report.spelling.map(([ours, listed]) => `${ours} and ${listed}`))}`,
  )
}

/**
 * Names each season that has rows of the squad without a person, as "N of M" with the names of
 * the rows (issues 1043 and 1048): a row without a person can't split its name or be tied to
 * the player of other seasons. No line for a season where every row has one.
 */
async function showPlayersWithoutPerson(db: Database, write: (line: string) => void): Promise<void> {
  const rows = await db
    .select({
      season: players.season,
      total: sql<number>`count(*)`,
      without: sql<number>`sum(${players.personId} is null)`,
    })
    .from(players)
    .groupBy(players.season)
    .orderBy(desc(players.season))

  const open = await db
    .select({ name: players.sourceName, season: players.season })
    .from(players)
    .where(isNull(players.personId))
    .orderBy(asc(players.sourceName))

  for (const { season, total, without } of rows) {
    if (Number(without) > 0) {
      const names = open.filter((row) => row.season === season).map((row) => printable(row.name))

      write(`Players without a person ${season}: ${Number(without)} of ${Number(total)}: ${names.join(', ')}`)
    }
  }
}

/**
 * Shows how many groups of persons look alike (`similarPersons`), with their titles. It is
 * information and no fault: the import merges none of these, and a person joins a title with
 * `personTitleAliases` or says they are two people with `personsWhoDiffer`.
 */
async function showSimilarPersons(db: Database, write: (line: string) => void): Promise<void> {
  const groups = await similarPersons(db)
  const names = await countPersonNames(db)

  write('')
  write(
    `Person names: ${names.sort_key} from a sort key, ${names.guess} guessed, ${names.manual} from the list, ${names.none} without a name`,
  )
  write(
    `Persons that look alike: ${groups.length}${groups.length === 0 ? '' : ` (${printable(groups.map((titles) => titles.join(' and ')).join(', '))})`}`,
  )
}

/**
 * Shows the health of the squad import for the current season. Returns true when it is
 * unhealthy.
 */
async function showSquadStatus(db: Database, now: Date, write: (line: string) => void): Promise<boolean> {
  const season = seasonOf(now)
  const [health] = await db.select().from(squadImports).where(eq(squadImports.season, season))
  const pages = await db
    .select()
    .from(wikipediaPages)
    .where(and(eq(wikipediaPages.season, season), eq(wikipediaPages.kind, 'squad')))

  return showImportStatus(`Squad ${season} (Wikipedia)`, health, pages, now, write)
}

/**
 * Shows how many goals of our players have no player in the table `players`, and whose they are
 * as the pages name them. It is information and no fault: the import keeps such a goal, and
 * links it when a later read of the squad or the matches allows.
 */
async function showUnlinkedGoals(db: Database, season: string, write: (line: string) => void): Promise<void> {
  const ours = (
    await db
      .select({
        ours: matchGoals.ours,
        ownGoal: matchGoals.ownGoal,
        player: matchGoals.sourceName,
        playerId: matchGoals.playerId,
      })
      .from(matchGoals)
      .innerJoin(matches, eq(matchGoals.matchId, matches.id))
      .where(eq(matches.season, season))
  ).filter((goal) => isGoalOfOurPlayer(goal))
  const unlinked = ours.filter((goal) => goal.playerId === null)
  const names = [...new Set(unlinked.map((goal) => goal.player))].sort((a, b) => a.localeCompare(b, 'nl'))

  write(
    `  goals of ours without a player: ${unlinked.length} of ${ours.length}${names.length === 0 ? '' : ` (${printable(names.join(', '))})`}`,
  )
}

/**
 * Shows the changes of a match that wait: what Wikipedia shows now against what the site shows,
 * and when the import takes the change over. They are information and no fault: the site shows
 * the old value until the change has stood for seven days in the season that is on, or a person
 * decides (`pnpm run import:changes`). It says nothing when none wait.
 */
async function showWaitingChanges(db: Database, now: Date, write: (line: string) => void): Promise<void> {
  const waiting = await waitingChanges(db)

  if (waiting.length === 0) {
    return
  }

  write('')
  const kept = await keptRemovals(db, waiting)

  write(`Changes of matches that wait: ${waiting.length}`)
  for (const change of waiting) {
    for (const line of describeWaitingChange(change, now, kept.has(change.id))) {
      write(`  ${line}`)
    }
  }
}
