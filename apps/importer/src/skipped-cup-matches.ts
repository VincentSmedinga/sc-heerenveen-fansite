import type { Database } from '@fansite/db/client'

import { matches } from '@fansite/db/schema'
import { and, eq } from 'drizzle-orm'

import { clean, clubName, months, withoutRefn } from './read-wikipedia.ts'

// The cup page can have a match of ours in a table that the readers do not read, such as an
// early round in a table of rows. The import then stores nothing for it, so it warns (#2562).

/** A row of a table of the cup page with a day and a match of sc Heerenveen. */
export type CupRow = { day: string; matchDate: string; teams: string }

/** A day as the cup page writes it: `24 september 2008`. */
const writtenDay = new RegExp(`^(\\d{1,2}) (${months.join('|')}) (\\d{4})$`, 'u')

/**
 * The attributes in front of a cell: `align="center" |`. One run without a choice of where to
 * stop, because anyone can edit the page.
 */
const attributes = /^[a-z-]+\s*=[^|[\]{}]*\|/iu

/** A cell that reaches over more rows, such as a day for two matches. */
const rowspan = /\browspan\s*=\s*["']?(\d{1,2})/iu

const oneDay = 24 * 60 * 60 * 1000

/**
 * The rows of the tables of a page with a day and a cell `A – B` where one side is
 * sc Heerenveen. A day with a `rowspan` counts for the rows it reaches over.
 * "Jong sc Heerenveen" is not us. A list of clubs or a draw has no such cell.
 */
export function readCupRows(text: string): CupRow[] {
  const rows: CupRow[] = []
  let spanned: undefined | { day: RegExpExecArray; rows: number }

  // A new row, and the start or end of a table.
  for (const row of withoutRefn(clean(text)).split(/^(?:\|-|\{\||\|\}).*$/mu)) {
    const lines = row.split(/\n|\|\|/u).map((line) => line.trim().replace(/^[|!]\s*/u, ''))

    if (lines.every((line) => line === '')) {
      continue
    }

    const cells = lines.map((line) => clubName(line.replace(attributes, '')))
    const teams = cells.find((cell) => {
      const sides = cell.split(/\s[–-]\s/u)

      return sides.length > 1 && sides.some((side) => side.replace(/\s*\*+$/u, '').toLowerCase() === 'sc heerenveen')
    })
    let day = spanned !== undefined && spanned.rows > 0 ? spanned.day : null

    if (spanned !== undefined) {
      spanned.rows -= 1
    }
    for (const [index, cell] of cells.entries()) {
      const found = writtenDay.exec(cell)

      if (found !== null) {
        const reach = Number(rowspan.exec(lines[index] ?? '')?.[1] ?? 1)

        day = found
        spanned = { day: found, rows: reach - 1 }
      }
    }

    if (day !== null && teams !== undefined) {
      const [written, date = '', month = '', year = ''] = day
      const number = String(months.indexOf(month) + 1).padStart(2, '0')

      rows.push({ day: written, matchDate: `${year}-${number}-${date.padStart(2, '0')}`, teams })
    }
  }

  return rows
}

/**
 * A warning for each match of ours on the cup page that we do not have, from any source. A day
 * next to the day of the page is the same match: the sources differ by a day now and then.
 */
export async function skippedCupWarnings(
  db: Pick<Database, 'select'>,
  season: string,
  page: { text: string; title: string },
): Promise<string[]> {
  const rows = readCupRows(page.text)

  if (rows.length === 0) {
    return []
  }

  const stored = await db
    .select({ matchDate: matches.matchDate })
    .from(matches)
    .where(and(eq(matches.season, season), eq(matches.competition, 'KNVB Beker')))

  return rows
    .filter((row) =>
      stored.every(({ matchDate }) => Math.abs(Date.parse(matchDate) - Date.parse(row.matchDate)) > oneDay),
    )
    .map(
      (row) =>
        `KNVB Beker: the page '${page.title}' has a match of ours that we did not read and do not have: ${row.day}, ${row.teams}`,
    )
}
