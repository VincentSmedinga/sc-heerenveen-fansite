import type { ResultGoal } from '@fansite/db/match-reports'

import { hasListedGoals, hasListedScore, listedResultFor } from '@fansite/db/listed-results'
import { Link } from '@fansite/design-system'

/**
 * What the credit of a page of a match takes from the list of results (#2725): the pages of
 * Wikipedia and of RSSSF the result and the goals were typed in from. Nothing when the match is
 * not in the list or the editors changed its result: that result is theirs. The page with the
 * goals is named only while the goals are those of the list.
 */
export function listedCredit(
  match: {
    competition: string
    goalsAgainst: null | number
    goalsFor: null | number
    home: boolean
    matchDate: string
    season: string
  },
  goals: readonly Pick<ResultGoal, 'minute' | 'ours' | 'sourceName' | 'stoppageMinutes'>[],
) {
  const line = listedResultFor(match)

  if (line === undefined || !hasListedScore(match, line)) {
    return {}
  }

  const goalsPage = line.goalsPage !== undefined && hasListedGoals(goals, line) ? line.goalsPage : undefined
  const extraPages = [line.resultPage, ...(goalsPage === undefined ? [] : [goalsPage])].map(({ name, url }) => ({
    href: url,
    name,
  }))

  return {
    extraPages,
    otherSource: (
      <>
        De uitslag staat ook bij <Link href={line.rsssf.url}>{line.rsssf.name}</Link>. De datum en de tegenstander komen
        uit het archief van de sc Heerenveen Fansite.
      </>
    ),
  }
}
