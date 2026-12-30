import { squadCompleteness } from '@fansite/db/squad-completeness'
import { describe, expect, it } from 'vitest'

import {
  cardPlayers,
  completenessSentence,
  isEnglishPage,
  type PersonSeason,
  squadPageName,
  squadParts,
  squadPersonsOf,
} from './season-squad'
import { squadData } from './test-squad'

const base = squadData.players[0]!

const player = (overrides: Partial<(typeof squadData.players)[number]>) => ({
  ...base,
  sourceName: overrides.name ?? base.sourceName,
  ...overrides,
})

describe('squadParts', () => {
  it('tells two lines of one name apart and gives each the number of its source (#1697)', () => {
    const [part] = squadParts(
      [
        player({ name: 'Jan Jansen', sourceName: 'J. Jansen' }),
        player({ name: 'Jan Jansen', sourceName: 'Jan Jansen' }),
      ],
      new Map([['J. Jansen', 3]]),
    )

    expect(part?.players.map((line) => [line.key, line.seasonLine])).toEqual([
      ['J. Jansen', '3e seizoen'],
      ['Jan Jansen', undefined],
    ])
  })

  it('keeps the order the query gave inside a part and the parts from the goal to the front', () => {
    const parts = squadParts([
      player({ name: 'Aanval Een', position: 'aanvaller', shirtNumber: 9 }),
      player({ name: 'Keeper Een', position: 'doelman', shirtNumber: 1 }),
      player({ name: 'Aanval Twee', position: 'aanvaller', shirtNumber: null }),
    ])

    expect(parts.map((part) => [part.label, part.players.map((line) => line.key)])).toEqual([
      ['Doelmannen', ['Keeper Een']],
      ['Aanvallers', ['Aanval Een', 'Aanval Twee']],
    ])
  })

  it('gives a player without a number an empty column where others have one, and no column where nobody has', () => {
    const parts = squadParts([
      player({ name: 'Een Keeper', position: 'doelman', shirtNumber: 1 }),
      player({ name: 'Twee Keeper', position: 'doelman', shirtNumber: null }),
      player({ name: 'Een Verdediger', position: 'verdediger', shirtNumber: null }),
    ])

    expect(parts[0]?.players.map((line) => line.shirtNumber)).toEqual([1, null])
    expect(parts[1]?.players.map((line) => line.shirtNumber)).toEqual([undefined])
  })

  it('gives a player without a country an empty place where others have one, and no place where nobody has', () => {
    const parts = squadParts([
      player({ country: 'NL', name: 'Een Keeper', position: 'doelman' }),
      player({ country: null, name: 'Twee Keeper', position: 'doelman' }),
      player({ country: null, name: 'Een Verdediger', position: 'verdediger' }),
    ])

    expect(parts[0]?.players.map((line) => line.country)).toEqual(['NL', null])
    expect(parts[1]?.players.map((line) => line.country)).toEqual([undefined])
  })

  it('splits a name as the person is kept, and shows a name without a kept name whole', () => {
    const [part] = squadParts([
      player({
        name: 'Joost van Aken',
        personFamilyName: 'Aken',
        personFamilyNamePrefix: 'van',
        personGivenName: 'Joost',
      }),
      player({ name: 'Naam Zonder Persoon' }),
    ])

    expect(part?.players.map(({ givenName, surname }) => [givenName, surname])).toEqual([
      ['Joost', 'van Aken'],
      ['Naam Zonder Persoon', ''],
    ])
  })

  it('has one list without a heading when nobody has a position, and nothing without players', () => {
    expect(squadParts([player({ position: null }), player({ name: 'Twee', position: null })])).toMatchObject([
      { label: null },
    ])
    expect(squadParts([])).toEqual([])
  })

  it('puts the players without a position last, as Positie onbekend', () => {
    expect(
      squadParts([player({ name: 'Zonder', position: null }), player({ name: 'Keeper', position: 'doelman' })]).map(
        (part) => part.label,
      ),
    ).toEqual(['Doelmannen', 'Positie onbekend'])
  })
})

describe('the line behind the name (#811)', () => {
  it('says the how-manyth season it is for a player with a number, and nothing for the others', () => {
    const parts = squadParts(
      [player({ name: 'Een Keeper', position: 'doelman' }), player({ name: 'Twee Keeper', position: 'doelman' })],
      new Map([['Een Keeper', 3]]),
    )

    expect(parts[0]?.players.map((line) => line.seasonLine)).toEqual(['3e seizoen', undefined])
  })

  it('gives the line in the one list of a season without positions too', () => {
    const parts = squadParts([player({ name: 'Een Speler', position: null })], new Map([['Een Speler', 1]]))

    expect(parts[0]?.players[0]?.seasonLine).toBe('1e seizoen')
  })
})

describe('completenessSentence', () => {
  it('says the squad is unknown for a season without a row', () => {
    expect(completenessSentence(undefined)).toBe('Van dit seizoen kennen we de selectie niet.')
  })

  it('names a season that is over, and never says "dit seizoen" about it', () => {
    expect(completenessSentence(undefined, undefined, '2007/08')).toBe('Van 2007/08 kennen we de selectie niet.')
    expect(
      completenessSentence(
        { bestSource: 'wedstrijdgegevens', level: 'deels', markedComplete: false, playerCount: 25 },
        25,
        '2007/08',
      ),
    ).toBe('We kennen 25 spelers van 2007/08, uit de wedstrijdgegevens. Wie niet speelde, ontbreekt waarschijnlijk.')

    for (const level of ['weinig', 'deels', 'bijna', 'compleet'] as const) {
      for (const bestSource of ['doelpunten', 'statistieken', 'selectie', 'wedstrijdgegevens'] as const) {
        expect(
          completenessSentence({ bestSource, level, markedComplete: false, playerCount: 5 }, 5, '2007/08'),
        ).not.toMatch(/dit seizoen|\bnog\b/)
      }
    }
  })

  it('says the list comes from the records, without a percentage, whatever the level', () => {
    for (const level of ['weinig', 'deels', 'bijna', 'compleet'] as const) {
      expect(
        completenessSentence({ bestSource: 'wedstrijdgegevens', level, markedComplete: false, playerCount: 25 }),
      ).toBe(
        'We kennen 25 spelers van dit seizoen, uit de wedstrijdgegevens. Wie niet speelde, ontbreekt waarschijnlijk.',
      )
    }
  })
})

describe('completenessSentence for a list from goals or the editors (#1040)', () => {
  it('says who is on the list and that the squad is not complete, for both sources', () => {
    for (const bestSource of ['doelpunten', 'redactie'] as const) {
      expect(completenessSentence({ bestSource, level: 'weinig', markedComplete: false, playerCount: 18 })).toBe(
        'We kennen 18 spelers van dit seizoen: wie scoorde of door de redactie is toegevoegd. De selectie is niet compleet.',
      )
    }
  })

  it('keeps the sentences of the other sources', () => {
    expect(
      completenessSentence({ bestSource: 'selectie', level: 'weinig', markedComplete: false, playerCount: 5 }),
    ).toBe('We kennen 5 spelers van dit seizoen, vooral wie scoorde of overkwam. De selectie is verre van compleet.')
    expect(
      completenessSentence({ bestSource: 'selectie', level: 'compleet', markedComplete: false, playerCount: 25 }),
    ).toContain('Waarschijnlijk staat iedereen')
  })
})

describe('a squad the editors marked as complete (#1675)', () => {
  const marked = { level: 'compleet', markedComplete: true, playerCount: 26 } as const
  const withRecords = [
    player({ name: 'Uit de selectie' }),
    player({ name: 'Uit wedstrijdgegevens', source: 'wedstrijdgegevens' }),
  ]

  it.each(['selectie', 'statistieken', 'doelpunten', 'redactie', 'wedstrijdgegevens'] as const)(
    'says that the editors say so, whatever the best source: %s',
    (bestSource) => {
      expect(completenessSentence({ ...marked, bestSource }, 26)).toBe(
        'We kennen 26 spelers van dit seizoen. Volgens de redactie is de selectie compleet.',
      )
    },
  )

  it('shows every player, also those from the records', () => {
    const completeness = { ...marked, bestSource: 'selectie' as const }

    expect(cardPlayers({ ...squadData, completeness, players: withRecords })).toHaveLength(2)
  })

  it('follows the sentences and the list as without a mark when a scorer is missing', () => {
    const completeness = { ...marked, bestSource: 'doelpunten' as const, level: 'deels' as const }

    expect(completenessSentence(completeness, 26)).toContain('De selectie is niet compleet.')
    expect(cardPlayers({ ...squadData, completeness, players: withRecords })).toHaveLength(1)
  })

  it('says nothing about the editors for a complete squad without a mark', () => {
    expect(completenessSentence({ ...marked, bestSource: 'selectie', markedComplete: false })).not.toContain('redactie')
  })
})

describe('the players the cards on Selecties count (#1954)', () => {
  const sources = (
    bestSource: 'selectie' | 'wedstrijdgegevens',
    markedComplete = false,
    level = 'compleet' as const,
  ) => ({
    bestSource,
    level,
    markedComplete,
  })
  // 2001/02 has a better source than the records, 2002/03 has only the records, and 2003/04 is
  // complete by the mark of the editors. 2004/05 has a better source, but only record rows.
  const rows: PersonSeason[] = [
    { personId: 1, season: '2001/02', source: 'selectie' },
    { personId: 2, season: '2001/02', source: 'wedstrijdgegevens' },
    { personId: 1, season: '2002/03', source: 'wedstrijdgegevens' },
    { personId: 3, season: '2002/03', source: 'wedstrijdgegevens' },
    { personId: 1, season: '2003/04', source: 'selectie' },
    { personId: 2, season: '2003/04', source: 'wedstrijdgegevens' },
    { personId: 4, season: '2004/05', source: 'wedstrijdgegevens' },
  ]
  const completeness = new Map([
    ['2001/02', sources('selectie')],
    ['2002/03', sources('wedstrijdgegevens')],
    ['2003/04', sources('selectie', true)],
    ['2004/05', sources('selectie')],
  ])

  it('leaves out the players from the records as the card Selectie does, and a season left without players', () => {
    expect(squadPersonsOf(rows, completeness)).toEqual(
      new Map([
        ['2001/02', [1]],
        ['2002/03', [1, 3]],
        ['2003/04', [1, 2]],
      ]),
    )
  })

  it('counts a person once in a season, also with a row from the records next to a better one', () => {
    const twice: PersonSeason[] = [
      { personId: 1, season: '2001/02', source: 'selectie' },
      { personId: 1, season: '2001/02', source: 'transfers' },
      { personId: 1, season: '2001/02', source: 'wedstrijdgegevens' },
    ]

    expect(squadPersonsOf(twice, new Map([['2001/02', sources('wedstrijdgegevens')]]))).toEqual(
      new Map([['2001/02', [1]]]),
    )
  })

  it('leaves the players from the records out of a season without completeness, as the card does', () => {
    expect(squadPersonsOf(rows.slice(0, 2), new Map())).toEqual(new Map([['2001/02', [1]]]))
    expect(
      cardPlayers({ ...squadData, completeness: undefined, players: [player({ source: 'wedstrijdgegevens' })] }),
    ).toEqual([])
  })
})

describe('the credit of the pages of the squad', () => {
  it('knows the page of the English Wikipedia by its title', () => {
    expect(isEnglishPage('2018–19 SC Heerenveen season')).toBe(true)
    expect(isEnglishPage('Sc Heerenveen in het seizoen 2018/19 (mannen)')).toBe(false)
  })

  it('names a single Dutch page by the season, and a season with more Dutch pages by their titles', () => {
    expect(squadPageName('Sc Heerenveen in het seizoen 2008/09 (mannen)', '2008/09', 1)).toBe('Selectie 2008/09')
    expect(squadPageName('Sc Heerenveen in het seizoen 2006/07', '2006/07', 2)).toBe(
      'Sc Heerenveen in het seizoen 2006/07',
    )
    expect(squadPageName('2018–19 SC Heerenveen season', '2018/19', 1)).toBe('Selectie 2018/19 (Engelse Wikipedia)')
  })
})

describe('the sentence of a running season whose table lags behind our matches (#1291)', () => {
  it('does not say that players are missing for the data of 2026/27 of 16 November 2026', () => {
    // 29 players, all ten scorers in the list, and a table of 18 goals against our 26.
    const list = Array.from({ length: 29 }, (_, index) => ({ name: `Speler ${index}`, personId: index + 1 }))
    const result = squadCompleteness({
      goalsTotal: 18,
      markedComplete: false,
      matchesTotal: null,
      players: list,
      playersPerSource: { selectie: 29 },
      scorers: list.slice(0, 10).map((player, index) => ({ ...player, goals: index < 6 ? 3 : 2 })),
      season: '2026/27',
      today: new Date('2026-11-16T12:00:00Z'),
    })

    expect(result.level).toBe('compleet')
    expect(
      completenessSentence({ bestSource: 'selectie', level: result.level, markedComplete: false, playerCount: 29 }),
    ).toBe('We kennen 29 spelers van dit seizoen. Waarschijnlijk staat iedereen uit de selectie erbij.')
  })
})
