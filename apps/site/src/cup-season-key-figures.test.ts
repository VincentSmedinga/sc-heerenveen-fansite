import { describe, expect, it } from 'vitest'

import { cupSeasonKeyFigures, europeSeasonKeyFigures } from './statistics-key-figures'

const match = (own: object = {}) => ({
  extraTime: false,
  goalsAgainst: 1,
  goalsFor: 2,
  penaltiesAgainst: null,
  penaltiesFor: null,
  status: 'played' as const,
  ...own,
})

const unknown = { outIn: undefined, progress: { kind: 'unknown' } as const }
const said = (text: string) => ({ outIn: undefined, progress: { kind: 'text', text } as const })

const lines = (...args: Parameters<typeof cupSeasonKeyFigures>) =>
  cupSeasonKeyFigures(...args).map(({ figure, label, note }) => [figure, label, note])

describe('cupSeasonKeyFigures', () => {
  it('says how we won the final, and counts no goal of a shoot-out', () => {
    expect(
      lines([match(), match({ goalsAgainst: 0, goalsFor: 0, penaltiesAgainst: 3, penaltiesFor: 4 })], said('Gewonnen')),
    ).toEqual([
      ['Gewonnen', 'de beker', 'na strafschoppen in de finale'],
      ['2–1', 'doelpunten', 'voor en tegen in 2 wedstrijden'],
    ])
    expect(lines([match({ extraTime: true })], said('Gewonnen'))[0]).toEqual([
      'Gewonnen',
      'de beker',
      'na verlenging in de finale',
    ])
    expect(lines([match()], said('Gewonnen'))).toEqual([
      ['Gewonnen', 'de beker', 'in de finale'],
      ['2–1', 'doelpunten', 'voor en tegen in 1 wedstrijd'],
    ])
  })

  it('names the round we went out in, or that the cup goes on', () => {
    expect(lines([match()], { outIn: 'Tweede ronde', progress: unknown.progress })[0]).toEqual([
      'Tweede ronde',
      'zo ver kwamen we',
      'in de beker',
    ])
    expect(lines([match()], said('Nog bezig'))[0]).toEqual(['Nog bezig', 'in de beker', undefined])
  })

  it('counts the matches when we do not know how far we got', () => {
    expect(lines([match(), match(), match({ goalsFor: null, status: 'result_unknown' })], unknown)).toEqual([
      ['2', 'wedstrijden', 'in de beker'],
      ['4–2', 'doelpunten', 'voor en tegen'],
    ])
  })

  it('has no figures without a played match', () => {
    expect(cupSeasonKeyFigures([match({ status: 'scheduled' })], unknown)).toEqual([])
  })
})

describe('europeSeasonKeyFigures', () => {
  const european = (text: string | undefined, tournaments: ('Intertoto Cup' | 'UEFA Cup')[] = ['UEFA Cup']) => ({
    progress: text === undefined ? ({ kind: 'unnamed' } as const) : ({ kind: 'text', text } as const),
    tournaments,
  })
  const europeLines = (...args: Parameters<typeof europeSeasonKeyFigures>) =>
    europeSeasonKeyFigures(...args).map(({ figure, label, note }) => [figure, label, note])

  it('says how far we got in the tournament of the last match', () => {
    expect(europeLines([match(), match()], european('Groepsfase', ['Intertoto Cup', 'UEFA Cup']))).toEqual([
      ['Groepsfase', 'zo ver kwamen we', 'in de UEFA Cup'],
      ['4–2', 'doelpunten', 'voor en tegen in 2 wedstrijden'],
    ])
  })

  it('counts the matches of each tournament without the name of a round', () => {
    expect(europeLines([match(), match()], european(undefined, ['Intertoto Cup', 'UEFA Cup']))).toEqual([
      ['2', 'wedstrijden', 'in de Intertoto Cup en de UEFA Cup'],
      ['4–2', 'doelpunten', 'voor en tegen'],
    ])
    expect(europeLines([match()], european(''))[0]).toEqual(['1', 'wedstrijd', 'in de UEFA Cup'])
  })

  it('has no figures without a played match', () => {
    expect(europeSeasonKeyFigures([match({ status: 'scheduled' })], european('Groepsfase'))).toEqual([])
  })
})
