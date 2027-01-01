// What the card Gegevens on the start of the admin counts (issue 3062), from the same
// functions as Voetbal › Gegevens.
import type { Database } from '@fansite/db/client'

import { readSeasonRows, type SquadWord } from '../data-overview'
import { readMatchGaps } from '../quality-table'

export async function readDataSummary(db: Database, now = new Date()) {
  const matchGaps = await readMatchGaps(db)
  const rows = await readSeasonRows(db, matchGaps, now)
  const seasons = new Set(rows.map((row) => row.season))
  const played = matchGaps.filter((match) => seasons.has(match.season) && match.status === 'played').length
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
