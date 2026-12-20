import { describe, expect, it } from 'vitest'

import type { AllMatch } from './matches'

import { europeanRefereesOf } from './european-referees'
import { themeMatches } from './test-theme-matches'

const european = (
  matchDate: string,
  referee: null | string,
  { country = 'AT', family = 'Fluiter', given = 'Test', season = '2012/13' } = {},
): AllMatch => ({
  ...themeMatches[0]!,
  competition: 'UEFA Cup',
  matchDate,
  referee,
  refereeCountry: referee === null ? null : country,
  refereeFamilyName: referee === null ? null : family,
  refereeGivenName: referee === null ? null : given,
  season,
})

const matches = [
  european('2004-10-28', 'Test Fluiter', { season: '2004/05' }),
  european('2012-12-12', 'Test Fluiter'),
  european('2006-07-15', 'Proef de Vries', { country: 'NO', family: 'Vries', given: 'Proef', season: '2006/07' }),
  european('2002-09-19', null, { season: '2002/03' }),
  // A Dutch match counts for no European referee.
  themeMatches[0]!,
]

describe('europeanRefereesOf', () => {
  it('counts the matches of the European referees, the one who had us last first', () => {
    const { known, played, referees } = europeanRefereesOf(matches, 'all')

    expect([known, played]).toEqual([3, 4])
    expect(
      referees.map(({ country, givenName, name, surname, years }) => [name, givenName, surname, country, years]),
    ).toEqual([
      ['Test Fluiter', 'Test', 'Fluiter', 'AT', '2004–2012'],
      ['Proef de Vries', 'Proef', 'de Vries', 'NO', '2006'],
    ])
    expect(referees[0]?.matches.map((match) => match.matchDate)).toEqual(['2012-12-12', '2004-10-28'])
  })

  it('is the same for the choice Europa, and nothing for the others', () => {
    expect(europeanRefereesOf(matches, 'europe')).toEqual(europeanRefereesOf(matches, 'all'))

    for (const choice of ['cup', 'league', 'playoffs'] as const) {
      expect(europeanRefereesOf(matches, choice).referees).toEqual([])
    }
  })

  it('has nobody without a European match with a referee', () => {
    expect(europeanRefereesOf([themeMatches[0]!], 'all').referees).toEqual([])
    expect(europeanRefereesOf([european('2002-09-19', null)], 'all').referees).toEqual([])
  })
})
