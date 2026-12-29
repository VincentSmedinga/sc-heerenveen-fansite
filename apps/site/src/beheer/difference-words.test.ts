import { oldSiteGoalsReason, sourceDifferenceReasons } from '@fansite/db/match-conflicts'
import { describe, expect, it } from 'vitest'

import { differenceWords } from './difference-words'

const firstSeenAt = new Date('2026-11-02T10:00:00Z')
const now = new Date('2026-11-03T10:00:00Z')
const season = '2026/27'

describe('the words of a difference', () => {
  it('names the entry and Wikipedia, with the day the import takes over, for a difference with an entry', () => {
    expect(
      differenceWords(
        { firstSeenAt, part: 'result', reason: 'wijkt af van de invoer van de redactie', season },
        { dataSource: 'wikipedia' },
        now,
      ),
    ).toMatchObject({
      heading: 'Wikipedia wijkt af: uitslag',
      keep: 'Houd onze invoer',
      note: expect.stringMatching(/^Onze invoer blijft staan tot je beslist\. Beslist niemand, .* 9 nov/),
      ours: 'Onze invoer',
      takeOver: 'Neem Wikipedia over',
      theirs: 'Wikipedia',
    })
  })

  it('promises no take-over for the goals of a match with a report, and points to the report (#1077)', () => {
    const difference = { firstSeenAt, reason: 'wijkt af van de invoer van de redactie', season }
    const goals = differenceWords({ ...difference, part: 'goals' }, { dataSource: 'wikipedia' }, now, true)

    expect(goals.note).toBe(
      'De doelpunten zijn van de wedstrijdgegevens en blijven staan. De import neemt Wikipedia hier nooit over. Heeft Wikipedia gelijk? Pas dan de gegevens aan.',
    )
    // The other parts of the match are not the report's.
    expect(differenceWords({ ...difference, part: 'result' }, { dataSource: 'wikipedia' }, now, true).note).toMatch(
      /Beslist niemand, .* 9 nov/,
    )
  })

  it('promises no take-over for a difference with an entry in a season that is over (#1025)', () => {
    const words = differenceWords(
      { firstSeenAt, part: 'result', reason: 'wijkt af van de invoer van de redactie', season: '2025/26' },
      { dataSource: 'wikipedia' },
      now,
    )

    expect(words).toMatchObject({
      keep: 'Houd onze invoer',
      note: 'Onze invoer blijft staan tot je beslist. Het seizoen is voorbij of bijna voorbij, dus de import neemt Wikipedia niet vanzelf over.',
      takeOver: 'Neem Wikipedia over',
    })
  })

  it('says that the kept goals are from the archive of the Fansite, not from Wikipedia (#2856)', () => {
    expect(
      differenceWords(
        { firstSeenAt, part: 'goals', reason: oldSiteGoalsReason, season: '1996/97' },
        { dataSource: 'wikipedia' },
        now,
        true,
      ),
    ).toEqual({
      heading: 'Doelpunten uit het archief van de Fansite tellen niet op',
      keep: 'Neem de lijst niet over',
      note: 'De lijst telt niet op tot de uitslag, dus de import zet haar niet bij de wedstrijd. Neem je haar over, vul haar dan aan.',
      ours: 'Stond bij de wedstrijd',
      takeOver: 'Neem de lijst over',
      theirs: 'Archief van de Fansite',
    })
  })

  it('names both sources for a difference between two sources, and promises no take-over', () => {
    expect(
      differenceWords(
        { firstSeenAt, part: 'facts', reason: sourceDifferenceReasons.wikipedia, season },
        { dataSource: 'oude-fansite' },
        now,
      ),
    ).toEqual({
      heading: 'Wikipedia wijkt af: gegevens',
      keep: 'Houd de sc Heerenveen Fansite',
      note: 'De wedstrijd komt van de sc Heerenveen Fansite, en die waarde blijft staan tot je beslist. De import neemt hier niets vanzelf over.',
      ours: 'De sc Heerenveen Fansite',
      takeOver: 'Neem Wikipedia over',
      theirs: 'Wikipedia',
    })
  })

  it('calls a match the editors added "onze invoer"', () => {
    expect(
      differenceWords(
        { firstSeenAt, part: 'kickoff', reason: sourceDifferenceReasons['oude-fansite'], season },
        { dataSource: 'redactie' },
        now,
      ),
    ).toMatchObject({
      heading: 'De sc Heerenveen Fansite wijkt af: aftrap',
      keep: 'Houd onze invoer',
      ours: 'Onze invoer',
      takeOver: 'Neem de sc Heerenveen Fansite over',
    })
  })
})
