import type { Connection, Pool, ResultSetHeader, RowDataPacket } from 'mysql2/promise'

import type { auditActions, ratingSources } from './schema.ts'

// The command that removes what fans filled in on acceptance (#2349): the predictions, the
// teams, the ratings, the answers and the stories of test accounts, before the release that
// names Fans in public. It never runs anywhere else than acceptance, and it never changes the
// accounts of the fans (the three accounts go to production).

/** The only value of `SITE_ENV` the command runs with. */
export const clearFansEnvironment = 'acceptance'

/** The actions of the audit log that belong to stories and to fans. Every other line stays. */
export const clearedAuditActions = [
  'story.approve',
  'story.reject',
  'story.remove',
  'supporter.rename',
  'supporter.block',
  'supporter.unblock',
  'supporter.forget-address',
] as const satisfies readonly (typeof auditActions)[number][]

/** The source of the averages that come from fans. The ones of the old fansite stay. */
export const clearedRatingSource = 'fans' satisfies (typeof ratingSources)[number]

/**
 * What the command removes, in the order it removes it. `table` is the label in the output,
 * `statement` the query that removes rows (or empties two columns), and `count` the query that
 * counts the rows it touches. Nothing here comes from outside.
 */
export type ClearStep = {
  count: string
  /** A statement with `?` for the values of `values`. */
  statement: string
  table: string
  values?: string[]
}

const auditPlaceholders = clearedAuditActions.map(() => '?').join(', ')

export const clearSteps: readonly ClearStep[] = [
  { count: 'SELECT COUNT(*) FROM predictions', statement: 'DELETE FROM predictions', table: 'predictions' },
  { count: 'SELECT COUNT(*) FROM fantasy_picks', statement: 'DELETE FROM fantasy_picks', table: 'fantasy_picks' },
  {
    count: 'SELECT COUNT(*) FROM fantasy_player_lines',
    statement: 'DELETE FROM fantasy_player_lines',
    table: 'fantasy_player_lines',
  },
  { count: 'SELECT COUNT(*) FROM player_ratings', statement: 'DELETE FROM player_ratings', table: 'player_ratings' },
  { count: 'SELECT COUNT(*) FROM coach_ratings', statement: 'DELETE FROM coach_ratings', table: 'coach_ratings' },
  {
    count: 'SELECT COUNT(*) FROM match_player_ratings WHERE source = ?',
    statement: 'DELETE FROM match_player_ratings WHERE source = ?',
    table: 'match_player_ratings (source fans)',
    values: [clearedRatingSource],
  },
  {
    count: 'SELECT COUNT(*) FROM match_coach_ratings WHERE source = ?',
    statement: 'DELETE FROM match_coach_ratings WHERE source = ?',
    table: 'match_coach_ratings (source fans)',
    values: [clearedRatingSource],
  },
  { count: 'SELECT COUNT(*) FROM quiz_entries', statement: 'DELETE FROM quiz_entries', table: 'quiz_entries' },
  {
    count:
      "SELECT COUNT(*) FROM quizzes WHERE source = 'redactie' AND (participants IS NOT NULL OR average_score_tenths IS NOT NULL)",
    statement:
      "UPDATE quizzes SET participants = NULL, average_score_tenths = NULL WHERE source = 'redactie' AND (participants IS NOT NULL OR average_score_tenths IS NOT NULL)",
    table: 'quizzes (source redactie, counters emptied)',
  },
  {
    count: 'SELECT COUNT(*) FROM supporter_stories',
    statement: 'DELETE FROM supporter_stories',
    table: 'supporter_stories',
  },
  {
    count: 'SELECT COUNT(*) FROM supporter_reminders',
    statement: 'DELETE FROM supporter_reminders',
    table: 'supporter_reminders',
  },
  {
    count: `SELECT COUNT(*) FROM audit_log WHERE action IN (${auditPlaceholders})`,
    statement: `DELETE FROM audit_log WHERE action IN (${auditPlaceholders})`,
    table: 'audit_log (stories and fans)',
    values: [...clearedAuditActions],
  },
]

/**
 * The tables with a `supporter_id` that the command leaves alone, with the reason. A test
 * compares this list and the steps above with the schema, so a new table of a game can't escape
 * unnoticed.
 */
export const keptSupporterTables = {
  supporter_email_changes: 'the account of a fan',
  supporter_login_links: 'the login of a fan',
  supporter_sessions: 'the login of a fan',
} as const

export type ClearReport = {
  /** Whether the rows were removed, or only counted. */
  removed: boolean
  /** The rows each step touches, or touched. */
  rows: { count: number; table: string }[]
}

/** Stops unless the environment is acceptance. Call it before you open the database. */
export function assertAcceptance(env: Record<string, string | undefined>) {
  const { SITE_ENV: siteEnv } = env

  if (siteEnv !== clearFansEnvironment) {
    throw new Error(
      `Refused: this command only runs on acceptance, and SITE_ENV is ${siteEnv ? `"${siteEnv}"` : 'not set'}. Nothing was read or changed.`,
    )
  }
}

/**
 * Counts what the command would remove (`apply` false, which changes nothing) or removes it,
 * all in one transaction, so an error leaves every table as it was. It gives counts only:
 * never a name or an address.
 */
export async function clearFansInput(
  pool: Pool,
  env: Record<string, string | undefined>,
  { apply = false }: { apply?: boolean } = {},
): Promise<ClearReport> {
  assertAcceptance(env)

  if (!apply) {
    const rows = []

    for (const step of clearSteps) {
      rows.push({ count: await countRows(pool, step), table: step.table })
    }

    return { removed: false, rows }
  }

  const connection = await pool.getConnection()

  try {
    await connection.beginTransaction()

    const rows = []

    for (const step of clearSteps) {
      const [result] = await connection.query<ResultSetHeader>(step.statement, step.values ?? [])

      rows.push({ count: result.affectedRows, table: step.table })
    }

    await connection.commit()

    return { removed: true, rows }
  } catch (error) {
    await connection.rollback()
    throw error
  } finally {
    connection.release()
  }
}

/** The lines the command writes: one for each table, and a closing line. */
export function describeClear({ removed, rows }: ClearReport) {
  const total = rows.reduce((sum, row) => sum + row.count, 0)

  return [
    removed ? 'Removed from acceptance:' : 'Dry run, nothing was changed. These rows would go:',
    ...rows.map((row) => `  ${row.table}: ${row.count}`),
    removed ? `Total: ${total} rows removed.` : `Total: ${total} rows. Run again with --remove to remove them.`,
  ]
}

async function countRows(executor: Connection | Pool, step: ClearStep) {
  const [rows] = await executor.query<RowDataPacket[]>(step.count, step.values ?? [])

  return Number(Object.values(rows[0] ?? {})[0] ?? 0)
}
