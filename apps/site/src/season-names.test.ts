import type { ClubWithNames } from '@fansite/db/club-name-periods'

import { describe, expect, it } from 'vitest'

import { emptyNameBook, nameBookOf, withTableNames } from './season-names'

const line = (name: string, start: { startDay?: string; startSeason?: string } = {}) => ({
  name,
  note: null,
  startDay: start.startDay ?? null,
  startSeason: start.startSeason ?? null,
})

// A club with a list, as the lists are kept: the table of a season wrote the newest name for
// the oldest seasons too, and "PEC Oefenstad" in the table is spelt with a dot in another one.
const oefenstad: ClubWithNames = {
  id: 7,
  lines: [
    line('FC Oefenstad'),
    line('Oefenstad Boys', { startDay: '2008-03-01' }),
    line('PEC Oefenstad', { startSeason: '2012/13' }),
  ],
  name: 'PEC Oefenstad',
  opponents: ['Oefenstad', 'P.E.C. Oefenstad'],
  otherNames: ['FC Oefenstad', 'Oefenstad Boys'],
}

// A club without a list is not in the book, whatever its spellings.
const book = nameBookOf([oefenstad])

describe('nameOn', () => {
  it('gives the name the club had on the day, whichever spelling the table uses', () => {
    expect(book.nameOn('PEC Oefenstad', '2005-05-01')).toBe('FC Oefenstad')
    expect(book.nameOn('Oefenstad', '2005-05-01')).toBe('FC Oefenstad')
    expect(book.nameOn('P.E.C. Oefenstad', '2013-05-01')).toBe('PEC Oefenstad')
  })

  it('changes the name on a day in the middle of a season, and not a day before', () => {
    expect(book.nameOn('PEC Oefenstad', '2008-02-29')).toBe('FC Oefenstad')
    expect(book.nameOn('PEC Oefenstad', '2008-03-01')).toBe('Oefenstad Boys')
    expect(book.nameOn('PEC Oefenstad', '2012-06-30')).toBe('Oefenstad Boys')
    expect(book.nameOn('PEC Oefenstad', '2012-07-01')).toBe('PEC Oefenstad')
  })

  it('ignores capitals, accents and punctuation, as `clubKeysOf` does', () => {
    expect(book.nameOn('pec OEFENSTAD', '2005-05-01')).toBe('FC Oefenstad')
    expect(book.nameOn('Oefenstad, Boys', '2013-05-01')).toBe('PEC Oefenstad')
  })

  it('keeps the spelling of Wikipedia for a name that belongs to no club', () => {
    expect(book.nameOn('FC Wageningen', '2005-05-01')).toBe('FC Wageningen')
  })

  it('keeps the spelling of Wikipedia for a club without a list', () => {
    expect(emptyNameBook.nameOn('FC Oefenstad', '2005-05-01')).toBe('FC Oefenstad')
    expect(nameBookOf([]).nameOn('Sparta', '2005-05-01')).toBe('Sparta')
  })

  it('keeps the spelling of Wikipedia on a day before the first start of a list', () => {
    const late = nameBookOf([
      {
        ...oefenstad,
        lines: [line('FC Oefenstad', { startSeason: '2000/01' }), line('PEC Oefenstad', { startSeason: '2012/13' })],
      },
    ])

    expect(late.nameOn('Oefenstad', '2000-06-30')).toBe('Oefenstad')
    expect(late.nameOn('Oefenstad', '2000-07-01')).toBe('FC Oefenstad')
  })

  it('leaves sc Heerenveen with its own spelling, even in a list', () => {
    const odd = nameBookOf([{ ...oefenstad, opponents: [...oefenstad.opponents, 'SC Heerenveen'] }])

    expect(odd.nameOn('sc Heerenveen', '2005-05-01')).toBe('sc Heerenveen')
    expect(odd.nameOn('SC Heerenveen', '2005-05-01')).toBe('SC Heerenveen')
  })

  it('gives a name that two clubs both have to the first club', () => {
    const second: ClubWithNames = { ...oefenstad, id: 9, lines: [line('Tweede Naam')], name: 'Tweede Naam' }

    expect(nameBookOf([oefenstad, second]).nameOn('Oefenstad', '2013-05-01')).toBe('PEC Oefenstad')
  })
})

describe('identityOf', () => {
  it('is the same for every name of a club, and for a name of no club it is the name', () => {
    expect(book.identityOf('FC Oefenstad')).toBe(book.identityOf('PEC Oefenstad'))
    expect(book.identityOf('P.E.C. Oefenstad')).toBe(book.identityOf('Oefenstad Boys'))
    expect(book.identityOf('Sparta')).toBe('Sparta')
    expect(book.identityOf('Sparta')).not.toBe(book.identityOf('PEC Oefenstad'))
  })
})

describe('listNamesOf', () => {
  it('has the names of the list of a club in order, and none for another club', () => {
    expect(book.listNamesOf(7)).toEqual(['FC Oefenstad', 'Oefenstad Boys', 'PEC Oefenstad'])
    expect(book.listNamesOf(1)).toEqual([])
  })
})

describe('withTableNames', () => {
  const rows = [
    { club: 'PEC Oefenstad', position: 1, validOn: '2008-05-01' },
    { club: 'Sparta', position: 2, validOn: '2008-05-01' },
    { club: 'sc Heerenveen', position: 3, validOn: '2008-05-01' },
  ]

  it('names each row on the day of the row, and changes nothing else', () => {
    expect(withTableNames(book, rows, { clubs: ['club'], dayOf: (row) => row.validOn })).toEqual([
      { club: 'Oefenstad Boys', position: 1, validOn: '2008-05-01' },
      { club: 'Sparta', position: 2, validOn: '2008-05-01' },
      { club: 'sc Heerenveen', position: 3, validOn: '2008-05-01' },
    ])
  })

  it('names both clubs of a result on the day it was played', () => {
    const results = [
      { awayClub: 'Sparta', homeClub: 'PEC Oefenstad', playedOn: '2008-02-01' },
      { awayClub: 'PEC Oefenstad', homeClub: 'Sparta', playedOn: '2008-03-01' },
    ]

    expect(withTableNames(book, results, { clubs: ['homeClub', 'awayClub'], dayOf: (row) => row.playedOn })).toEqual([
      { awayClub: 'Sparta', homeClub: 'FC Oefenstad', playedOn: '2008-02-01' },
      { awayClub: 'Oefenstad Boys', homeClub: 'Sparta', playedOn: '2008-03-01' },
    ])
  })

  it('does not change the rows it was given', () => {
    withTableNames(book, rows, { clubs: ['club'], dayOf: (row) => row.validOn })

    expect(rows[0]?.club).toBe('PEC Oefenstad')
  })
})
