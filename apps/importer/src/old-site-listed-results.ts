// The step `uitslagenlijst` of the import of the old Fansite (#2725): puts the results and the
// goals of `listedResults` on the matches the archive recorded nothing of. It only fills a gap:
// a result or goals that are there stay, so those of the editors do too. A second run changes
// nothing, and the step `matches` does not empty a listed result again.

import { hasListedScore, type ListedResult, listedResultFor, listedResults } from '@fansite/db/listed-results'
import { lockedFields } from '@fansite/db/match-edits'
import { readSpelledPersons } from '@fansite/db/person-spellings'
import { matchEdits, matches, matchGoals, matchReports, players } from '@fansite/db/schema'
import { readNamedPlayers } from '@fansite/db/shown-name'
import { and, eq, isNull } from 'drizzle-orm'

import type { OldSiteMatch } from './old-site-file.ts'
import type { OldSiteDatabase, OldSiteStepReport } from './old-site-step.ts'

import { playerLinker } from './link-players.ts'
import { storeGoals } from './match-changes.ts'
import { oldSiteSource } from './old-site-matches.ts'

export async function importListedResults(
  db: OldSiteDatabase,
  oldMatches: readonly Pick<OldSiteMatch, 'dateTime'>[],
  list: readonly ListedResult[] = listedResults,
): Promise<OldSiteStepReport> {
  const report: OldSiteStepReport = { changed: 0, created: 0, lines: [], skipped: 0, unchanged: 0 }

  // A line whose match is not in the files at all is not for these files.
  for (const line of list.filter((one) => oldMatches.some((match) => match.dateTime.startsWith(one.date)))) {
    const label = `${line.season} ${line.date} against ${line.opponent}`
    const found = (
      await db
        .select()
        .from(matches)
        .where(
          and(
            eq(matches.season, line.season),
            eq(matches.competition, line.competition),
            eq(matches.matchDate, line.date),
          ),
        )
    ).filter((match) => listedResultFor(match, [line]) !== undefined && match.dataSource === oldSiteSource)
    const [match] = found

    if (found.length !== 1 || match === undefined) {
      report.skipped += 1
      report.lines.push(`${label}: not filled, the archive has ${found.length} matches that fit`)
      continue
    }

    const [edit] = await db.select().from(matchEdits).where(eq(matchEdits.matchId, match.id))
    const gap =
      match.goalsFor === null && match.goalsAgainst === null && ['result_unknown', 'scheduled'].includes(match.status)
    let changed = false

    if (gap && !lockedFields(edit).includes('goalsFor')) {
      await db
        .update(matches)
        .set({ goalsAgainst: line.goalsAgainst, goalsFor: line.goalsFor, status: 'played' })
        .where(and(eq(matches.id, match.id), isNull(matches.goalsFor), isNull(matches.goalsAgainst)))
      changed = true
      report.lines.push(`${label}: result ${line.goalsFor}-${line.goalsAgainst} filled from the list`)
    } else if (!hasListedScore(match, line)) {
      report.skipped += 1
      report.lines.push(
        `${label}: left as it is, the database has ${match.goalsFor ?? '?'}-${match.goalsAgainst ?? '?'} and the list ${line.goalsFor}-${line.goalsAgainst}`,
      )
      continue
    }

    if (await storeListedGoals(db, match.id, line, edit?.goalsEdited === true)) {
      changed = true
      report.lines.push(`${label}: ${line.goals.length} goals stored from the list`)
    }

    if (changed) {
      report.changed += 1
    } else {
      report.unchanged += 1
    }
  }

  return report
}

/**
 * Stores the goals of a line on a match that has none, unless the editors filled in its goals
 * or saved a report. A goal of ours is linked to the player of the season, by `playerLinker`.
 */
async function storeListedGoals(
  db: OldSiteDatabase,
  matchId: number,
  line: ListedResult,
  goalsEdited: boolean,
): Promise<boolean> {
  if (line.goals.length === 0 || goalsEdited) {
    return false
  }

  const [stored] = await db.select().from(matchGoals).where(eq(matchGoals.matchId, matchId)).limit(1)
  const [report] = await db.select().from(matchReports).where(eq(matchReports.matchId, matchId))

  if (stored !== undefined || (report !== undefined && report.savedBy !== null)) {
    return false
  }

  const squad = await readNamedPlayers(db, eq(players.season, line.season))
  const link = playerLinker(squad, await readSpelledPersons(db))
  const goals = line.goals.map((one) => {
    const goal = { ...one, ownGoal: false, penalty: false, playerPage: null }
    const playerId = link(goal)

    return { ...goal, personId: squad.find((player) => player.id === playerId)?.personId ?? null, playerId }
  })

  await storeGoals(db, matchId, goals)

  return true
}
