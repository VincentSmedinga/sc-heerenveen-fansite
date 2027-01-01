// The visits of the site for Site › Bezoek (issue 3066), with the settings of the daily report.
// GoatCounter limits the number of calls, and a day that is over does not change: so a run asks
// for yesterday, and for an older day only while it is missing.
import { yesterdayOf } from '@fansite/db/day-figures'
import { visitorDays, visitsSchema, type VisitsValue } from '@fansite/db/site-status'
import { readGoatCounterReadEnv } from '@fansite/shared/report-env'
import { setTimeout as sleep } from 'node:timers/promises'

import type { StatusContext, StatusReader } from './reader.ts'

import { readVisitors, readVisits } from '../goatcounter.ts'

/** How many pages the page Bezoek names. */
const mostViewed = 5

/** The time between two calls, in milliseconds: GoatCounter takes four a second. */
const pause = 500

export async function readVisitsValue(
  { env, now, previous }: StatusContext,
  wait: () => Promise<unknown> = () => sleep(pause),
): Promise<VisitsValue> {
  if (!env['GOATCOUNTER_URL'] || !env['GOATCOUNTER_READ_TOKEN']) {
    return { configured: false }
  }

  const settings = readGoatCounterReadEnv(env)
  const before = visitsSchema.safeParse(previous)
  const known = new Map(
    before.success && before.data.configured ? before.data.days.map((day) => [day.date, day.visitors]) : [],
  )
  const yesterday = yesterdayOf(now)
  const { pages, visitors } = await readVisits(settings, yesterday.start, yesterday.end, mostViewed)

  known.set(yesterday.date, visitors)

  const days = [{ date: yesterday.date, visitors }]
  let day = yesterday
  let answers = true

  for (let count = 1; count < visitorDays; count++) {
    day = yesterdayOf(day.start)

    let found = known.get(day.date)

    if (found === undefined && answers) {
      try {
        await wait()
        found = await readVisitors(settings, day.start, day.end)
      } catch {
        // What is read stays; the next run asks for the rest.
        answers = false
      }
    }

    if (found !== undefined) {
      days.unshift({ date: day.date, visitors: found })
    }
  }

  return { configured: true, days, pages }
}

export const visitsReader: StatusReader = { read: (context) => readVisitsValue(context), subject: 'visits' }
