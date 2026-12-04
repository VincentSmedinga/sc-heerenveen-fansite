import { describe, expect, it } from 'vitest'

import { cupFinalsWonOf, cupOutcomeOf, cupRunningOf } from '#src/cup-outcome'

type Row = Parameters<typeof cupOutcomeOf>[0][number]

const cupMatch = (round: string, day: string, own: Partial<Row> = {}): Row => ({
  competition: 'KNVB Beker',
  goalsAgainst: 0,
  goalsFor: 1,
  matchDate: day,
  penaltiesAgainst: null,
  penaltiesFor: null,
  round,
  status: 'played',
  ...own,
})

describe('cupOutcomeOf', () => {
  it('is won after a final that goes to penalties and is won there', () => {
    expect(
      cupOutcomeOf([
        cupMatch('Halve finale', '2009-03-01'),
        cupMatch('Finale', '2009-05-01', { goalsAgainst: 2, goalsFor: 2, penaltiesAgainst: 4, penaltiesFor: 5 }),
      ]),
    ).toEqual({ kind: 'won' })
  })

  it('names the round we lost in, in lower case in the line and with a capital alone', () => {
    expect(
      cupOutcomeOf([
        cupMatch('Tweede ronde', '2025-09-01'),
        cupMatch('Achtste finale', '2025-12-01', { goalsAgainst: 2, goalsFor: 1 }),
      ]),
    ).toEqual({ kind: 'lost', line: 'Uitgeschakeld in de achtste finale', round: 'Achtste finale' })
  })

  it('counts a lost shoot-out as a loss', () => {
    expect(
      cupOutcomeOf([
        cupMatch('Derde ronde', '2012-12-19', { goalsAgainst: 2, goalsFor: 2, penaltiesAgainst: 7, penaltiesFor: 6 }),
      ]),
    ).toEqual({ kind: 'lost', line: 'Uitgeschakeld in de derde ronde', round: 'Derde ronde' })
  })

  it('says a lost final was lost, not that we were knocked out', () => {
    expect(cupOutcomeOf([cupMatch('Finale', '1997-05-01', { goalsAgainst: 4, goalsFor: 2 })])).toEqual({
      kind: 'lost',
      line: 'Verloren in de finale',
      round: 'Finale',
    })
  })

  it('says a season that ends in the Verliezersfinale was out in the semi-final, won or lost', () => {
    const semi = cupMatch('Halve finale', '1998-05-07', { goalsAgainst: 3, goalsFor: 0 })
    const out = { kind: 'lost', line: 'Uitgeschakeld in de halve finale', round: 'Halve finale' }

    expect(cupOutcomeOf([semi, cupMatch('Verliezersfinale', '1998-05-14', { goalsAgainst: 1, goalsFor: 3 })])).toEqual(
      out,
    )
    expect(cupOutcomeOf([semi, cupMatch('Verliezersfinale', '1998-05-14', { goalsAgainst: 3, goalsFor: 1 })])).toEqual(
      out,
    )
    // Not played yet: no outcome.
    expect(
      cupOutcomeOf([
        semi,
        cupMatch('Verliezersfinale', '1998-05-14', { goalsAgainst: null, goalsFor: null, status: 'scheduled' }),
      ]),
    ).toBeUndefined()
  })

  it('has no outcome while the cup goes on, or when the last result is not there', () => {
    expect(
      cupOutcomeOf([
        cupMatch('Eerste ronde', '2026-09-01'),
        cupMatch('Tweede ronde', '2026-10-28', { goalsAgainst: null, goalsFor: null, status: 'scheduled' }),
      ]),
    ).toBeUndefined()
    expect(
      cupOutcomeOf([cupMatch('Eerste ronde', '2026-09-01', { goalsAgainst: null, goalsFor: null })]),
    ).toBeUndefined()
  })

  it('has no outcome for a round without a name, a level score without a shoot-out, or no cup at all', () => {
    expect(cupOutcomeOf([cupMatch('Wedstrijd 6', '1997-03-01', { goalsAgainst: 3 })])).toBeUndefined()
    expect(cupOutcomeOf([cupMatch('Kwartfinale', '2017-02-01', { goalsAgainst: 1 })])).toBeUndefined()
    expect(cupOutcomeOf([{ ...cupMatch('Speelronde 3', '2025-08-30'), competition: 'Eredivisie' }])).toBeUndefined()
    expect(cupOutcomeOf([])).toBeUndefined()
  })

  it('has no outcome after a won match that is not the final', () => {
    expect(cupOutcomeOf([cupMatch('Halve finale', '2009-03-01')])).toBeUndefined()
  })
})

describe('cupFinalsWonOf', () => {
  it('counts every won final, also one that was won on penalties', () => {
    expect(
      cupFinalsWonOf([
        cupMatch('Halve finale', '2009-03-01'),
        cupMatch('Finale', '2009-05-17', { goalsAgainst: 2, goalsFor: 2, penaltiesAgainst: 4, penaltiesFor: 5 }),
        cupMatch('Finale', '2012-05-01'),
      ]),
    ).toBe(2)
  })

  it('counts nothing for a lost final, a final still to come or without its result, or a final of another competition', () => {
    expect(
      cupFinalsWonOf([
        cupMatch('Finale', '1997-05-08', { goalsAgainst: 4, goalsFor: 2 }),
        cupMatch('Finale', '2026-05-01', { goalsAgainst: null, goalsFor: null, status: 'scheduled' }),
        cupMatch('Finale', '2001-05-01', { goalsAgainst: 1 }),
        { ...cupMatch('Finale', '1999-05-01'), competition: 'Johan Cruijff Schaal' },
      ]),
    ).toBe(0)
  })

  it('counts nothing for a match without the name of its round, as the old matches have', () => {
    expect(cupFinalsWonOf([cupMatch('Wedstrijd 6', '1997-05-01')])).toBe(0)
  })
})

describe('cupRunningOf', () => {
  it('is running while the last cup match is still to be played, also after it is put off', () => {
    const won = cupMatch('Eerste ronde', '2026-10-28')

    for (const status of ['scheduled', 'postponed'] as const) {
      expect(cupRunningOf([won, cupMatch('Tweede ronde', '2026-12-02', { status })])).toBe(true)
    }
  })

  it('is running after a won match that is not the final, also one won on penalties', () => {
    expect(cupRunningOf([cupMatch('Tweede ronde', '2026-12-02')])).toBe(true)
    expect(
      cupRunningOf([cupMatch('Tweede ronde', '2026-12-02', { goalsAgainst: 1, penaltiesAgainst: 3, penaltiesFor: 4 })]),
    ).toBe(true)
  })

  it('is over after a won Verliezersfinale: it was the last match of the cup for us', () => {
    expect(cupRunningOf([cupMatch('Verliezersfinale', '1998-05-14', { goalsAgainst: 1, goalsFor: 3 })])).toBe(false)
  })

  it('is over after a lost match, a won final or a result we miss', () => {
    expect(cupRunningOf([cupMatch('Tweede ronde', '2026-12-02', { goalsAgainst: 2 })])).toBe(false)
    expect(cupRunningOf([cupMatch('Finale', '2027-04-18')])).toBe(false)
    expect(
      cupRunningOf([
        cupMatch('Tweede ronde', '2026-12-02', { goalsAgainst: null, goalsFor: null, status: 'result_unknown' }),
      ]),
    ).toBe(false)
  })

  it('looks at neither a cancelled match nor another competition, and is false without a cup match', () => {
    const lost = cupMatch('Tweede ronde', '2026-12-02', { goalsAgainst: 2 })

    expect(cupRunningOf([lost, cupMatch('Derde ronde', '2027-01-12', { status: 'cancelled' })])).toBe(false)
    expect(cupRunningOf([lost, { ...cupMatch('Speelronde 20', '2027-01-12'), competition: 'Eredivisie' }])).toBe(false)
    expect(cupRunningOf([])).toBe(false)
  })
})
