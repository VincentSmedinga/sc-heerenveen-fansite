import { describe, expect, it } from 'vitest'

import { shownHalfTime } from './half-time'
import { recordedMatch } from './test-records'

/** The record of the tests, with a stored score at half-time of this source. */
const stored = (home: number, away: number, source: 'doelpunten' | 'oude-fansite' | 'redactie') => {
  const recorded = recordedMatch()

  Object.assign(recorded.match, { halfTimeAgainst: away, halfTimeFor: home, halfTimeSource: source })

  return recorded
}

// The record of the tests has our goal in minute 12, the penalty of the opponent in minute 40
// and the own goal of the opponent in minute 78, after half-time.
describe('the score at half-time', () => {
  it('is what the editors filled in', () => {
    expect(shownHalfTime(stored(0, 0, 'redactie'))).toEqual({ score: { against: 0, for: 0 }, source: 'redactie' })
  })

  it('follows from the goals of a complete record when nothing is stored', () => {
    expect(shownHalfTime(recordedMatch())).toEqual({ score: { against: 1, for: 1 }, source: 'doelpunten' })
  })

  it('takes the goals of a complete record over a score of the old fansite', () => {
    expect(shownHalfTime(stored(0, 0, 'oude-fansite'))).toEqual({ score: { against: 1, for: 1 }, source: 'doelpunten' })
  })

  it('takes the goals of a complete record over a stored score from the goals that is out of date (#2360)', () => {
    expect(shownHalfTime(stored(0, 0, 'doelpunten'))).toEqual({ score: { against: 1, for: 1 }, source: 'doelpunten' })
  })

  it.each(['doelpunten', 'oude-fansite'] as const)(
    'keeps a stored score of %s, on its own side, when the record cannot give one (#2360)',
    (source) => {
      const recorded = stored(1, 0, source)

      recorded.stored.record.status = 'bezig'

      expect(shownHalfTime(recorded)).toEqual({ score: { against: 0, for: 1 }, source })
    },
  )

  it('is null when it is not known', () => {
    const recorded = recordedMatch()

    recorded.stored.record.status = 'bezig'

    expect(shownHalfTime(recorded)).toBeNull()
  })

  it('is null for a match that is not played yet', () => {
    const recorded = stored(1, 0, 'redactie')

    recorded.match.status = 'scheduled'

    expect(shownHalfTime(recorded)).toBeNull()
  })
})
