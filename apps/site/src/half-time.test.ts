import { describe, expect, it } from 'vitest'

import { shownHalfTime } from './half-time'
import { reportedMatch } from './test-reports'

/** The report of the tests, with a stored score at half-time of this source. */
const stored = (home: number, away: number, source: 'doelpunten' | 'oude-fansite' | 'redactie') => {
  const reported = reportedMatch()

  Object.assign(reported.match, { halfTimeAgainst: away, halfTimeFor: home, halfTimeSource: source })

  return reported
}

// The report of the tests has our goal in minute 12, the penalty of the opponent in minute 40
// and the own goal of the opponent in minute 78, after half-time.
describe('the score at half-time', () => {
  it('is what the editors filled in', () => {
    expect(shownHalfTime(stored(0, 0, 'redactie'))).toEqual({ score: { against: 0, for: 0 }, source: 'redactie' })
  })

  it('follows from the goals of a complete report when nothing is stored', () => {
    expect(shownHalfTime(reportedMatch())).toEqual({ score: { against: 1, for: 1 }, source: 'doelpunten' })
  })

  it('takes the goals of a complete report over a score of the old fansite', () => {
    expect(shownHalfTime(stored(0, 0, 'oude-fansite'))).toEqual({ score: { against: 1, for: 1 }, source: 'doelpunten' })
  })

  it('takes the goals of a complete report over a stored score from the goals that is out of date (#2360)', () => {
    expect(shownHalfTime(stored(0, 0, 'doelpunten'))).toEqual({ score: { against: 1, for: 1 }, source: 'doelpunten' })
  })

  it.each(['doelpunten', 'oude-fansite'] as const)(
    'keeps a stored score of %s, on its own side, when the report cannot give one (#2360)',
    (source) => {
      const reported = stored(1, 0, source)

      reported.stored.report.status = 'bezig'

      expect(shownHalfTime(reported)).toEqual({ score: { against: 0, for: 1 }, source })
    },
  )

  it('is null when it is not known', () => {
    const reported = reportedMatch()

    reported.stored.report.status = 'bezig'

    expect(shownHalfTime(reported)).toBeNull()
  })

  it('is null for a match that is not played yet', () => {
    const reported = stored(1, 0, 'redactie')

    reported.match.status = 'scheduled'

    expect(shownHalfTime(reported)).toBeNull()
  })
})
