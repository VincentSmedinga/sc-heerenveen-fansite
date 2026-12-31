import { sql } from 'drizzle-orm'

import { matchEdits, matches, matchRecords, type PreviousMatchSource } from './schema.ts'

// The names are written out with their table. Drizzle leaves the table out of a column in a
// query on one table, and the subqueries here then would not reach the match.
const ofMatch = (column: { name: string }) => sql`${matches}.${sql.identifier(column.name)}`

/**
 * What a query of matches adds for the credit, as the types of the public pages have it: both
 * are optional, so a list that has no credit of its own, such as a search, can leave them out.
 */
export type WithCreditFields<Match> = Omit<Match, 'editorEntered' | 'previousSources'> & {
  editorEntered?: boolean
  previousSources?: null | PreviousMatchSource[]
}

/** The rows of a public list of matches, in the types that list promises. */
export const withCreditFields = <
  Match extends { editorEntered?: boolean; previousSources?: null | PreviousMatchSource[] },
>(
  rows: Match[],
): WithCreditFields<Match>[] => rows

/**
 * Whether our editors entered something of a match, for the sentence about them in the credit:
 * they added the match, typed its half-time score, filled in a part of it (`match_edits`) or
 * saved its record. The centenary book writes over the last three, so what they had entered
 * before it (`previous_sources`) counts too.
 */
export const editorEntered = sql<boolean>`(
  ${ofMatch(matches.dataSource)} = 'redactie'
  or coalesce(${ofMatch(matches.halfTimeSource)} = 'redactie', 0)
  or coalesce(find_in_set('redactie', ${ofMatch(matches.previousSources)}) > 0, 0)
  or exists (select 1 from ${matchEdits} where ${matchEdits}.${sql.identifier(matchEdits.matchId.name)} = ${ofMatch(matches.id)})
  or exists (select 1 from ${matchRecords} where ${matchRecords}.${sql.identifier(matchRecords.matchId.name)} = ${ofMatch(matches.id)} and ${matchRecords}.${sql.identifier(matchRecords.savedBy.name)} is not null)
)`.mapWith((value) => Boolean(Number(value)))
