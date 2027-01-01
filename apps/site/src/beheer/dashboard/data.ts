// What the card Gegevens on the start of the admin counts (issue 3062), from the same
// functions as Voetbal › Gegevens.
import type { Database } from '@fansite/db/client'

import { matches } from '@fansite/db/schema'
import { and, count, eq, inArray } from 'drizzle-orm'

import { readSeasonRows, type SquadWord } from '../data-overview'
import { readMatchGaps } from '../quality-table'

export async function readDataSummary(db: Database, now = new Date()) {
  const matchGaps = await readMatchGaps(db)
  const rows = await readSeasonRows(db, matchGaps, now)
  const [found] = await db
    .select({ total: count() })
    .from(matches)
    .where(
      and(
        eq(matches.status, 'played'),
        inArray(
          matches.season,
          rows.map((row) => row.season),
        ),
      ),
    )
  const played = found?.total ?? 0
  const squads = (word: SquadWord) => rows.filter((row) => row.squad === word).length
  const missing = (key: 'opstelling' | 'toeschouwers') => {
    const total = rows.reduce((sum, row) => sum + row.counts[key], 0)

    return { missing: total, present: Math.max(0, played - total) }
  }

  return {
    attendance: missing('toeschouwers'),
    lineUps: missing('opstelling'),
    squads: { bijna: squads('Bijna'), compleet: squads('Compleet'), deels: squads('Deels') },
  }
}
