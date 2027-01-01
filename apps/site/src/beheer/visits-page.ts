// What Site › Bezoek and the card Gisteren show of the visits (issue 3066), read from the
// database and nowhere else: the importer asks GoatCounter.
import type { Database } from '@fansite/db/client'

import { countFigures, yesterdayOf } from '@fansite/db/day-figures'
import { readSiteStatus, visitsSchema, type VisitsValue } from '@fansite/db/site-status'

import { type Figure, figureOf } from './site-status-page'

export const visitsPath = '/beheer/bezoek'

/** How many days the table of the fans has. */
const fanDays = 5

/**
 * The new fans and the entries in the games of the last days, the newest first, and the number
 * of fans now. The games are counted as on the card Gisteren, so Útblinker counts the fans who
 * gave a grade.
 */
export async function readFanDays(db: Database, now: Date) {
  const days: { date: string; entries: number; newFans: number }[] = []
  let day = yesterdayOf(now)
  let total = 0

  for (let count = 0; count < fanDays; count++) {
    const { fans } = await countFigures(db, day)

    total = fans.accounts
    days.push({
      date: day.date,
      entries: fans.predictions + fans.raters + fans.picks + fans.quizEntries,
      newFans: fans.newAccounts,
    })
    day = yesterdayOf(day.start)
  }

  return { days, total }
}

export async function readVisitsFigure(db: Database): Promise<Figure<VisitsValue>> {
  return figureOf((await readSiteStatus(db)).get('visits'), visitsSchema)
}

/** The visitors of the day before `now`, when they are known. */
export function visitorsYesterday({ known }: Figure<VisitsValue>, now: Date): number | undefined {
  if (!known?.value.configured) return undefined

  const { date } = yesterdayOf(now)

  return known.value.days.find((day) => day.date === date)?.visitors
}
