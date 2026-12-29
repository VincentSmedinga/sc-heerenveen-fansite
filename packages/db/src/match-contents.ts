// What goes with a match when it is deleted and does not come back (issue 2431): what fans
// filled in, the quotes of the forum and the report. The importer, the mail about a match that
// left Wikipedia, the admin and the command `import:changes` all ask here, so they agree on
// which match a person has to decide about.
import { count, eq, inArray, sum } from 'drizzle-orm'

import type { Database } from './client.ts'

import {
  coachRatings,
  fantasyPicks,
  matchAppearances,
  matchCoachRatings,
  matchPlayerRatings,
  matchPredictionCounts,
  matchQuotes,
  matchReports,
  playerRatings,
  predictions,
  supporterStories,
} from './schema.ts'

/**
 * The counts of one match. The predictions and grades of the old fansite are in them, as far as
 * it kept counts. A sent reminder is not: it is nothing a fan filled in.
 */
export type MatchContents = {
  grades: number
  picks: number
  predictions: number
  quotes: number
  report: boolean
  stories: number
}

const none: MatchContents = { grades: 0, picks: 0, predictions: 0, quotes: 0, report: false, stories: 0 }

/** What a person has to confirm before the match goes, as one line to compare. */
export function contentsToken(contents: MatchContents): string {
  const { grades, picks, predictions: predicted, quotes, report, stories } = contents

  return [predicted, picks, grades, stories, quotes, report ? 1 : 0].join('-')
}

/** The counts in Dutch, such as "2 voorspellingen, 1 cijfer en het verslag". Empty for none. */
export function describeContents(contents: MatchContents): string {
  const counted = (amount: number, one: string, more: string) =>
    amount === 0 ? [] : [`${amount} ${amount === 1 ? one : more}`]
  const parts = [
    ...counted(contents.predictions, 'voorspelling', 'voorspellingen'),
    ...counted(contents.picks, 'keuze in Fjouwer', 'keuzes in Fjouwer'),
    ...counted(contents.grades, 'cijfer', 'cijfers'),
    ...counted(contents.stories, 'stukje van een fan', 'stukjes van fans'),
    ...counted(contents.quotes, 'citaat van het forum', 'citaten van het forum'),
    ...(contents.report ? ['de wedstrijdgegevens'] : []),
  ]
  const last = parts.pop()

  return parts.length === 0 ? (last ?? '') : `${parts.join(', ')} en ${last}`
}

/** Whether fans filled something in at the match. The importer never removes such a match. */
export function hasFanInput(contents: MatchContents): boolean {
  return contents.predictions + contents.picks + contents.grades + contents.stories > 0
}

/** Whether taking the match away needs a confirmation in the admin. */
export function needsConfirmation(contents: MatchContents): boolean {
  return hasFanInput(contents) || contents.quotes > 0 || contents.report
}

/** The counts of these matches, each of them in the map, also one with nothing. */
export async function readMatchContents(
  db: Pick<Database, 'select'>,
  matchIds: number[],
): Promise<Map<number, MatchContents>> {
  const found = new Map(matchIds.map((id) => [id, { ...none }]))

  if (matchIds.length === 0) {
    return found
  }

  const add = (
    rows: { id: null | number; total: null | number | string }[],
    use: (of: MatchContents, total: number) => void,
  ) => {
    for (const row of rows) {
      const contents = row.id === null ? undefined : found.get(row.id)

      if (contents !== undefined) {
        use(contents, Number(row.total ?? 0))
      }
    }
  }

  add(
    await db
      .select({ id: predictions.matchId, total: count() })
      .from(predictions)
      .where(inArray(predictions.matchId, matchIds))
      .groupBy(predictions.matchId),
    (of, total) => (of.predictions += total),
  )

  // A supporter of the old fansite predicted a half-time and a full-time score, so the larger
  // of the two numbers says how many predicted.
  const archived = new Map<number, number>()

  for (const row of await db
    .select({ id: matchPredictionCounts.matchId, total: sum(matchPredictionCounts.predictionCount) })
    .from(matchPredictionCounts)
    .where(inArray(matchPredictionCounts.matchId, matchIds))
    .groupBy(matchPredictionCounts.matchId, matchPredictionCounts.kind)) {
    archived.set(row.id, Math.max(archived.get(row.id) ?? 0, Number(row.total ?? 0)))
  }
  add(
    [...archived].map(([id, total]) => ({ id, total })),
    (of, total) => (of.predictions += total),
  )

  add(
    await db
      .select({ id: fantasyPicks.matchId, total: count() })
      .from(fantasyPicks)
      .where(inArray(fantasyPicks.matchId, matchIds))
      .groupBy(fantasyPicks.matchId),
    (of, total) => (of.picks += total),
  )

  // The grades supporters give now, and the averages with their number of ratings. The averages
  // of the fans are worked out from those grades, so only the larger of the two counts.
  const live = new Map<number, number>()
  const averaged = new Map<number, number>()
  const archivedGrades = new Map<number, number>()
  const tally = (map: Map<number, number>, id: number, total: number) => map.set(id, (map.get(id) ?? 0) + total)

  for (const row of await db
    .select({ id: matchAppearances.matchId, total: count() })
    .from(playerRatings)
    .innerJoin(matchAppearances, eq(playerRatings.appearanceId, matchAppearances.id))
    .where(inArray(matchAppearances.matchId, matchIds))
    .groupBy(matchAppearances.matchId)) {
    tally(live, row.id, row.total)
  }
  for (const row of await db
    .select({ id: coachRatings.matchId, total: count() })
    .from(coachRatings)
    .where(inArray(coachRatings.matchId, matchIds))
    .groupBy(coachRatings.matchId)) {
    tally(live, row.id, row.total)
  }
  for (const table of [matchPlayerRatings, matchCoachRatings]) {
    for (const row of await db
      .select({ id: table.matchId, source: table.source, total: sum(table.ratingCount) })
      .from(table)
      .where(inArray(table.matchId, matchIds))
      .groupBy(table.matchId, table.source)) {
      tally(row.source === 'fans' ? averaged : archivedGrades, row.id, Number(row.total ?? 0))
    }
  }
  for (const [id, contents] of found) {
    contents.grades = Math.max(live.get(id) ?? 0, averaged.get(id) ?? 0) + (archivedGrades.get(id) ?? 0)
  }

  add(
    await db
      .select({ id: supporterStories.matchId, total: count() })
      .from(supporterStories)
      .where(inArray(supporterStories.matchId, matchIds))
      .groupBy(supporterStories.matchId),
    (of, total) => (of.stories += total),
  )
  add(
    await db
      .select({ id: matchQuotes.matchId, total: count() })
      .from(matchQuotes)
      .where(inArray(matchQuotes.matchId, matchIds))
      .groupBy(matchQuotes.matchId),
    (of, total) => (of.quotes += total),
  )
  add(
    await db
      .select({ id: matchReports.matchId, total: count() })
      .from(matchReports)
      .where(inArray(matchReports.matchId, matchIds))
      .groupBy(matchReports.matchId),
    (of, total) => (of.report = total > 0),
  )

  return found
}
