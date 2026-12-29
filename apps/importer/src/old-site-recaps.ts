// The step `recaps` of the import of the old fansite (issue 2871): the written report of a
// match, in `match_recaps`. It is apart from the match record with line-ups and events
// (`match_records`), which this file never touches.
import type { Match } from '@fansite/db/schema'

import { findMatchByDate } from '@fansite/db/match-lookup'
import { matches, matchRecaps } from '@fansite/db/schema'
import { eq } from 'drizzle-orm'

import type { OldSiteData, OldSiteRecapOfSeason } from './old-site-file.ts'
import type { OldSiteDatabase, OldSiteStepReport } from './old-site-step.ts'

import { oldSiteClubIds } from './old-site-clubs.ts'
import { deriveOldSiteMatches, matchKey, oldSiteSeason, oldSiteSource } from './old-site-matches.ts'

const textFields = ['summary', 'firstHalf', 'secondHalf', 'reactions', 'conclusion'] as const

type RecapTexts = Record<(typeof textFields)[number], null | string>

/** The five parts of a recap as the database holds them: a part that is not there is null. */
const textsOf = (recap: OldSiteRecapOfSeason): RecapTexts => ({
  conclusion: recap.conclusion ?? null,
  firstHalf: recap.firstHalf ?? null,
  reactions: recap.reactions ?? null,
  secondHalf: recap.secondHalf ?? null,
  summary: recap.summary ?? null,
})

/** The recaps of the files by their match in the database, and those that have none. */
export type PlacedOldSiteRecaps = {
  placed: Map<number, OldSiteRecapOfSeason>
  /** Lines for the log: each recap that no match takes, with the reason. */
  skipped: { reason: 'no-match' | 'taken'; recap: OldSiteRecapOfSeason }[]
}

/**
 * Writes the recaps of the files onto their matches: what differs, and nothing that is the
 * same, so a second run changes nothing. `hidden_at` is the editors' (#2873) and is never
 * touched. A row whose recap is no longer in the files is removed. A recap without a match
 * is a line of the report.
 */
export async function importOldSiteRecaps(db: OldSiteDatabase, data: OldSiteData): Promise<OldSiteStepReport> {
  const report: OldSiteStepReport = { changed: 0, created: 0, lines: [], skipped: 0, unchanged: 0 }
  const { placed, skipped } = await placeOldSiteRecaps(db, data)

  for (const { reason, recap } of skipped) {
    report.skipped += 1
    report.lines.push(
      `skipped the recap of ${oldSiteSeason(recap.season)} ${recap.matchCode}: ${
        reason === 'no-match'
          ? 'there is no match for it in the database'
          : 'its match has the recap of another match of the files'
      }`,
    )
  }

  const stored = new Map((await db.select().from(matchRecaps)).map((row) => [row.matchId, row]))

  for (const [matchId, recap] of placed) {
    const texts = textsOf(recap)
    const row = stored.get(matchId)

    stored.delete(matchId)

    if (row === undefined) {
      await db.insert(matchRecaps).values({ ...texts, matchId })
      report.created += 1
    } else if (textFields.some((field) => row[field] !== texts[field])) {
      await db.update(matchRecaps).set(texts).where(eq(matchRecaps.matchId, matchId))
      report.changed += 1
    } else {
      report.unchanged += 1
    }
  }

  for (const matchId of stored.keys()) {
    await db.delete(matchRecaps).where(eq(matchRecaps.matchId, matchId))
    report.changed += 1
    report.lines.push(`removed a recap that the files no longer have (match ${matchId})`)
  }

  return report
}

/**
 * Finds the match of each recap. It is the one against the same club within a day, of whatever
 * source; failing that, the match of the old fansite in the same competition and round.
 */
export async function placeOldSiteRecaps(
  db: Pick<OldSiteDatabase, 'select'>,
  data: OldSiteData,
): Promise<PlacedOldSiteRecaps> {
  const derived = new Map(
    deriveOldSiteMatches(data.matches).map((one) => [`${one.match.season}/${one.match.code}`, one]),
  )
  const clubIds = await oldSiteClubIds(db, data.clubs)
  const own = new Map<string, Match>()

  for (const row of await db.select().from(matches).where(eq(matches.dataSource, oldSiteSource))) {
    own.set(matchKey(row), row)
  }

  const result: PlacedOldSiteRecaps = { placed: new Map(), skipped: [] }

  for (const recap of data.recaps) {
    const one = derived.get(`${recap.season}/${recap.matchCode}`)
    const values = one?.values ?? null
    const clubId = one === undefined ? undefined : clubIds.get(one.clubCode)
    let matchId: number | undefined

    if (values !== null && clubId !== undefined) {
      const found = await findMatchByDate(db, {
        clubId,
        competition: values.competition,
        date: values.matchDate,
        season: values.season,
      })
      const inRound = own.get(matchKey(values))

      matchId = found.kind === 'found' ? found.match.id : inRound?.clubId === clubId ? inRound.id : undefined
    }

    if (matchId === undefined) {
      result.skipped.push({ reason: 'no-match', recap })
    } else if (result.placed.has(matchId)) {
      result.skipped.push({ reason: 'taken', recap })
    } else {
      result.placed.set(matchId, recap)
    }
  }

  return result
}
