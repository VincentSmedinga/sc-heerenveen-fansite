import { describe, expect, it } from 'vitest'

import type { PlayerSeason } from './player-seasons'

import { playerKeyFigures } from './player-key-figures'

const season = (name: string, extra: Partial<PlayerSeason> = {}): PlayerSeason => ({
  assists: 1,
  cleanSheetMatches: [],
  cleanSheets: undefined,
  conceded: undefined,
  goalMoments: [],
  goals: 4,
  goalsByCompetition: {},
  lineupMatches: [],
  matchesInSeason: 34,
  minutes: 2500,
  played: 30,
  playedHow: undefined,
  recordedMatches: 34,
  red: 0,
  season: name,
  shirtNumber: undefined,
  source: 'lineups',
  started: 28,
  yellow: 2,
  ...extra,
})

const text = ({ figures }: ReturnType<typeof playerKeyFigures>) =>
  figures.map(({ figure, label }) => `${figure} ${label.replaceAll('\u00ad', '')}`)

const lineOf = (seasons: PlayerSeason[], line?: Parameters<typeof playerKeyFigures>[1]) =>
  playerKeyFigures(seasons, line).note

describe('the key figures of a player', () => {
  it('has the seasons, matches, goals and assists of a forward, in that order', () => {
    const seasons = [season('2003/04', { goals: 19 }), season('2002/03', { goals: 5 })]

    expect(text(playerKeyFigures(seasons, 'aanvaller'))).toEqual([
      '2 seizoenen',
      '60 wedstrijden',
      '24 doelpunten',
      '2 assists',
    ])
    expect(lineOf(seasons, 'aanvaller')).toBe('Tussen 2002 en 2004.')
  })

  it('has no note under a figure', () => {
    const { figures } = playerKeyFigures([season('2001/02')], 'aanvaller')

    expect(figures.every((figure) => figure.note === undefined)).toBe(true)
  })

  it('drops the matches and assists of a forward without line-ups', () => {
    const seasons = [
      season('2009/10', { assists: undefined, played: undefined, source: 'none' }),
      season('2003/04', { assists: undefined, played: undefined, source: 'none' }),
    ]

    expect(text(playerKeyFigures(seasons, 'aanvaller'))).toEqual(['2 seizoenen', '8 doelpunten'])
    expect(lineOf(seasons, 'aanvaller')).toBe('Tussen 2003 en 2010.')
  })

  it('names the figures that not every season has', () => {
    const seasons = [season('2003/04'), season('2002/03', { assists: undefined, played: undefined, source: 'none' })]

    expect(lineOf(seasons, 'aanvaller')).toBe(
      'Tussen 2002 en 2004. Wedstrijden en assists alleen in 1 van de 2 seizoenen.',
    )
  })

  it('names one figure that alone is limited', () => {
    const seasons = [season('2003/04'), season('2002/03', { assists: undefined })]

    expect(lineOf(seasons, 'aanvaller')).toBe('Tussen 2002 en 2004. Assists alleen in 1 van de 2 seizoenen.')
  })

  it('names the figures for a limit in seasons, also when it holds for all of them', () => {
    const empty = { assists: undefined, goals: undefined, played: undefined, source: 'none' } as const

    expect(lineOf([season('2003/04'), season('2002/03', empty)], 'aanvaller')).toBe(
      'Tussen 2002 en 2004. Wedstrijden, doelpunten en assists alleen in 1 van de 2 seizoenen.',
    )
  })

  it('says a limit of every count without naming them', () => {
    expect(lineOf([season('2001/02', { source: 'some-lineups' })], 'aanvaller')).toBe(
      'In 2001/02. Uit de wedstrijden met een opstelling.',
    )
    expect(lineOf([season('2026/27', { source: 'wikipedia' })], 'middenvelder')).toBe(
      'In 2026/27. Uit de tabel van Wikipedia, niet alle competities.',
    )
  })

  it('has the seasons, matches, clean sheets and goals against per match of a goalkeeper', () => {
    const seasons = [
      season('2003/04', { cleanSheets: 18, conceded: 41, played: 43 }),
      season('2002/03', { cleanSheets: 7, conceded: 61, played: 38 }),
    ]

    expect(text(playerKeyFigures(seasons, 'doelman'))).toEqual([
      '2 seizoenen',
      '81 wedstrijden',
      '25 keer de nul',
      '1,26 tegendoelpunten per wedstrijd',
    ])
    expect(lineOf(seasons, 'doelman')).toBe('Tussen 2002 en 2004.')
  })

  it('says of a defender that a clean sheet counts with him in the line-up', () => {
    const seasons = [season('2001/02', { cleanSheets: 17 })]

    expect(text(playerKeyFigures(seasons, 'verdediger'))).toEqual([
      '1 seizoen',
      '30 wedstrijden',
      '17 keer de nul',
      '4 doelpunten',
    ])
    expect(lineOf(seasons, 'verdediger')).toBe('In 2001/02. Keer de nul telt met hem in de basis.')
  })

  it('has the seasons, matches, goals and assists of a midfielder', () => {
    expect(text(playerKeyFigures([season('2001/02')], 'middenvelder')).map((line) => line.split(' ')[1])).toEqual([
      'seizoen',
      'wedstrijden',
      'doelpunten',
      'assist',
    ])
  })

  it('has the seasons, matches, goals and assists of a player without a line', () => {
    expect(text(playerKeyFigures([season('2001/02')], undefined))).toEqual([
      '1 seizoen',
      '30 wedstrijden',
      '4 doelpunten',
      '1 assist',
    ])
  })

  it('shows no row and no line when fewer than two figures are known', () => {
    expect(
      playerKeyFigures(
        [season('2001/02', { assists: undefined, goals: undefined, played: undefined, source: 'none' })],
        undefined,
      ),
    ).toEqual({ figures: [], note: '', shortLimits: [] })
  })
})

describe('the key figure assists under the limit (#2609)', () => {
  const assistsOf = (seasons: PlayerSeason[]) =>
    text(playerKeyFigures(seasons, 'aanvaller')).filter((figure) => figure.includes('assist'))

  it('counts every known assist and says that not all are known', () => {
    const seasons = [season('2003/04', { assists: 2 }), season('2002/03', { assists: 1, assistsPartly: true })]

    expect(assistsOf(seasons)).toEqual(['3 assists'])
    expect(lineOf(seasons, 'aanvaller')).toBe('Tussen 2002 en 2004. Assists niet allemaal bekend.')
  })

  it('falls away at nought when a season is under the limit, and stays when every season is known', () => {
    const none = season('2002/03', { assists: 0 })

    expect(assistsOf([season('2003/04', { assists: 0, assistsPartly: true }), none])).toEqual([])
    expect(assistsOf([season('2003/04', { assists: 0 }), none])).toEqual(['0 assists'])
  })
})

describe('a nought we do not know for sure (#2911)', () => {
  const nought = { assists: 0, cleanSheets: 0, conceded: 0, goals: 0, played: 0 } as const
  const rowOf = (seasons: PlayerSeason[], line: Parameters<typeof playerKeyFigures>[1]) =>
    text(playerKeyFigures(seasons, line))

  it('leaves out no matches and no assists without every line-up, and keeps sure goals', () => {
    const seasons = [season('2003/04', nought), season('2002/03', { ...nought, recordsPartly: true })]

    expect(rowOf(seasons, 'aanvaller')).toEqual(['2 seizoenen', '0 doelpunten'])
    expect(lineOf(seasons, 'aanvaller')).toBe('Tussen 2002 en 2004.')
  })

  it('leaves out no goals when we miss a maker, and keeps the sure matches', () => {
    const seasons = [season('2003/04', { ...nought, scorersPartly: true })]

    expect(rowOf(seasons, 'aanvaller')).toEqual(['1 seizoen', '0 wedstrijden', '0 assists'])
  })

  it('keeps every nought of a player of whom we know everything', () => {
    expect(rowOf([season('2003/04', nought)], 'aanvaller')).toEqual([
      '1 seizoen',
      '0 wedstrijden',
      '0 doelpunten',
      '0 assists',
    ])
  })

  it('leaves out no clean sheets and no goals against without every line-up or result', () => {
    const keeper = { cleanSheets: 0, conceded: 0, played: 3 } as const

    expect(rowOf([season('2003/04', { ...keeper, recordsPartly: true })], 'doelman')).toEqual([
      '1 seizoen',
      '3 wedstrijden',
    ])
    expect(rowOf([season('2003/04', keeper)], 'doelman')).toEqual([
      '1 seizoen',
      '3 wedstrijden',
      '0 keer de nul',
      '0,00 tegendoelpunten per wedstrijd',
    ])
  })

  it('keeps a figure above nought from a part of the matches, with its line', () => {
    const seasons = [season('2003/04', { recordsPartly: true, scorersPartly: true, source: 'some-lineups' })]

    expect(rowOf(seasons, 'aanvaller')).toEqual(['1 seizoen', '30 wedstrijden', '4 doelpunten', '1 assist'])
    expect(lineOf(seasons, 'aanvaller')).toBe('In 2003/04. Uit de wedstrijden met een opstelling.')
  })

  it('has no row and no line when only the seasons are left', () => {
    const seasons = [season('2003/04', { ...nought, recordsPartly: true, scorersPartly: true })]

    expect(playerKeyFigures(seasons, 'aanvaller')).toEqual({ figures: [], note: '', shortLimits: [] })
  })
})
