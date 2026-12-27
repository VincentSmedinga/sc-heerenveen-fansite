import type { ResultGoal } from '@fansite/db/match-reports'

import { hasListedGoals, hasListedScore, listedResultFor } from '@fansite/db/listed-results'
import { Link } from '@fansite/design-system'

/**
 * What the credit of a page of a match takes from the list of results (#2725): the pages of
 * Wikipedia and of RSSSF the result and the goals were typed in from. Each is named as long as
 * what it gave is shown: the pages of the result while the score is that of the list, and the
 * page of the goals while the goals are. Nothing when the match is not in the list, or the
 * editors changed both.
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

  if (line === undefined) {
    return {}
  }

  const score = hasListedScore(match, line)
  const goalsPage = line.goalsPage !== undefined && hasListedGoals(goals, line) ? line.goalsPage : undefined
  const extraPages = [...(score ? [line.resultPage] : []), ...(goalsPage === undefined ? [] : [goalsPage])].map(
    ({ name, url }) => ({ href: url, name }),
  )

  if (extraPages.length === 0) {
    return {}
  }

  return {
    extraPages,
    otherSource: (
      <>
        {score ? (
          <>
            De uitslag staat ook bij <Link href={line.rsssf.url}>{line.rsssf.name}</Link>.{' '}
          </>
        ) : null}
        De datum en de tegenstander komen uit het archief van de sc Heerenveen Fansite.
      </>
    ),
  }
}
