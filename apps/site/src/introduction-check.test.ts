import { describe, expect, it } from 'vitest'

import { checkIntroduction } from './introduction-check'
import { factsHashOf, type FactSheet } from './player-fact-sheet'
import { fixedFactsSchema } from './player-fixed-facts'

const sheet: FactSheet = {
  against: [
    {
      away: 'FC Voorbeeld',
      club: 'FC Voorbeeld',
      competition: 'Eredivisie',
      date: '2012-04-11',
      goals: ['25', '45+2', '63'],
      home: 'sc Heerenveen',
      round: 'Speelronde 29',
      score: '0–5',
    },
  ],
  allReports: false,
  allScorers: false,
  birthPlace: 'Testdorp',
  birthYear: 1989,
  country: 'Denemarken',
  countryCode: 'DK',
  line: 'middenvelder',
  matches: [
    {
      assists: 0,
      away: 'Testclub',
      competition: 'KNVB Beker',
      date: '2021-02-17',
      goals: ['88'],
      home: 'sc Heerenveen',
      round: 'Kwartfinale',
      score: '4–3',
      start: 'basis',
    },
  ],
  name: 'Piet de Proef',
  seasons: [{ missingReports: 3, season: '2020/21', shirtNumber: 6, source: 'some-lineups' }],
  totals: { seasons: 1 },
}

/** The same player with every report and every scorer. */
const complete: FactSheet = {
  ...sheet,
  allReports: true,
  allScorers: true,
  totals: { goals: 1, matches: 21, seasons: 1, starts: 1 },
}

const check = (text: string, of = sheet) => checkIntroduction(of, { text })

describe('checkIntroduction', () => {
  it('finds nothing in a text that keeps to the sheet', () => {
    expect(
      check(
        'De Deense middenvelder uit Testdorp scoorde in april 2012 drie keer voor FC Voorbeeld en wij verloren met 0–5. ' +
          'Bijna negen jaar later droeg De Proef nummer 6. In de kwartfinale van de KNVB Beker tegen Testclub maakte hij in de 88e minuut de 4–3. ' +
          'Zijn wedstrijden begonnen in februari 2021, in het seizoen 2020/21, en in de eerste helft niet eerder.',
      ),
    ).toEqual([])
  })

  it('refuses a straight quote or apostrophe', () => {
    expect(check("Hij kwam van FC l'Ami.")).toContain('text: a straight quote or apostrophe; write ’ ‘ “ ”')
    expect(check('Hij kwam van FC Voorbeeld.')).toEqual([])
  })

  it('refuses the Útblinker and a grade (#2888)', () => {
    for (const word of ['Útblinker', 'Uitblinker', 'útblinkers', 'cijfer', 'cijfers', 'rapportcijfer']) {
      expect(checkIntroduction(sheet, { text: `Een ${word} was er.` }).join()).toContain(
        `"${word}" can't be said: a text names no Útblinker and no grade`,
      )
    }
  })

  it('refuses "ons" in two sentences in a row', () => {
    expect(check('Hij kwam bij ons. Bij ons bleef hij.')).toEqual(['text: "ons" is in two sentences in a row'])
    expect(check('Hij kwam bij ons. Daarna bleef hij. Bij ons dus.')).toEqual([])
  })

  it('takes a word of the story of the club for no other name', () => {
    expect(check('Na Tomasson en Huntelaar kwam hij, een van de Scandinaviërs.')).toEqual([])
  })

  it('takes a written number or a plain word at the start of a sentence for no name', () => {
    expect(check('Eenentwintig wedstrijden. Verdediger was hij niet.', complete)).toEqual([])
  })

  const twice = { ...sheet.matches[0]!, date: '2021-02-20', goals: ['1', '2', '3', '4'] }

  it('counts our goals and matches per opponent when we have them all', () => {
    const of = { ...complete, matches: [...complete.matches, twice] }

    expect(check('Tegen Testclub maakte hij vijf keer een doelpunt.', of)).toEqual([])
  })

  // Enough matches that their count is no other number on the sheet.
  const times = <Item>(count: number, item: Item) => Array.from({ length: count }, () => item)
  const seven = [...complete.matches, ...times(6, { ...sheet.matches[0]!, date: '2021-02-20', goals: [] })]

  it.each([
    ['his matches', 'Hij speelde zeven wedstrijden.', { allReports: false }],
    ['his goals per opponent', 'Tegen Testclub maakte hij vijf keer een doelpunt.', { allScorers: false }],
  ])('reports a count of %s that is not complete', (_name, text, missing) => {
    const matches = text.includes('wedstrijden') ? seven : [...complete.matches, twice]

    expect(check(text, { ...complete, matches })).toEqual([])
    expect(check(text, { ...complete, ...missing, matches })).toEqual([expect.stringContaining('is not on the sheet')])
  })

  it.each([
    ['the matches against us', 'Zeven wedstrijden kwamen er tegen ons.'],
    ['his goals against us', 'Hij maakte er vier tegen ons.'],
  ])('never counts %s', (_name, text) => {
    const more = times(6, { ...complete.against[0]!, date: '2013-04-11', goals: [] })
    const against = [
      ...complete.against,
      { ...complete.against[0]!, date: '2013-04-12', goals: ['1'] },
      ...more.slice(1),
    ]

    expect(check(text, { ...complete, against })).toEqual([expect.stringContaining('is not on the sheet')])
  })

  it.each([
    ['Hij maakte zeker 1 doelpunt.', 'zeker'],
    ['Van de wedstrijden die we kennen won hij.', 'die we kennen'],
    ['Zijn bekende goal kwam in 2021.', 'bekende'],
    ['Van dat jaar kennen we de 4–3.', 'kennen we'],
    ['Meer weten we niet.', 'weten we'],
    ['In onze gegevens staat de 4–3.', 'In onze gegevens'],
  ])('refuses the doubt in "%s", also with every report', (text, word) => {
    expect(check(text, complete)).toContainEqual(expect.stringContaining(`"${word}" can't be said`))
  })

  it.each(['meestal', 'vaak', 'altijd', 'laatste', 'eerst', 'eerste', 'enige', 'nooit'])(
    'refuses "%s" without every report',
    (word) => {
      expect(check(`Hij scoorde ${word}.`)).toEqual([expect.stringContaining(`"${word}" can't be said`)])
      expect(check(`Hij scoorde ${word}.`, complete)).toEqual([])
    },
  )

  const current: FactSheet = { ...complete, runningSeason: '2020/21', totals: {} }

  it.each(['Nu', 'dit seizoen', 'tot nu toe'])('refuses "%s" for a player of the current squad', (words) => {
    const text = `Hij scoorde ${words === 'Nu' ? 'nu' : words} in de 88e minuut.`

    expect(check(text, current)).toContainEqual(expect.stringContaining('of the current squad'))
    expect(check(text, complete)).toEqual([])
  })

  it.each(['meestal', 'vaak', 'altijd', 'laatste', 'enige', 'nooit'])(
    'refuses "%s" for a player of the current squad',
    (word) => {
      expect(check(`Hij scoorde ${word}.`, current)).toEqual([expect.stringContaining('when he plays again')])
    },
  )

  it('takes a first time and a set phrase of a player of the current squad', () => {
    expect(check('Hij scoorde eerst op de laatste speeldag.', current)).toEqual([])
  })

  it('does not count the lists of a player of the current squad', () => {
    const of = { ...current, matches: seven }

    expect(check('Hij speelde zeven wedstrijden.', of)).toEqual([expect.stringContaining('is not on the sheet')])
    expect(
      check('Tegen Testclub maakte hij vijf keer een doelpunt.', { ...current, matches: [...complete.matches, twice] }),
    ).toEqual([expect.stringContaining('is not on the sheet')])
  })

  it('takes a set phrase and a word that a fixed fact says', () => {
    expect(
      check('Na de laatste speeldag speelde hij nooit in de eerste divisie.', {
        ...sheet,
        fixedFacts: { prizes: [{ prize: 'Nooit opgeven', source: 'archive', year: 2021 }] },
      }),
    ).toEqual([])
  })

  const fixedFacts: NonNullable<FactSheet['fixedFacts']> = {
    clubs: [{ club: 'Voorbeeld Boys', source: 'archive', when: 'after', year: 2023 }],
    internationals: [{ caps: 17, source: 'archive', team: 'Verzinland' }],
    matches: [{ date: '2021-02-17', note: 'Zijn moeder Truus zat op de tribune met 31 anderen.', source: 'archive' }],
    prizes: [{ prize: 'Zilveren Schoen', source: 'archive and Wikipedia', year: 2024 }],
  }

  it('takes the numbers and names of a fact from a hint that fits no other kind (#2507)', () => {
    const other = [
      { note: 'Zijn bijnaam was Kwispel, met 87 goals voor de jeugd.', source: 'hint' as const, year: 2019 },
    ]
    const text = 'Kwispel maakte in 2019 al 87 goals.'

    expect(check(text, { ...sheet, fixedFacts: { other } })).toEqual([])
    expect(check(text).length).toBeGreaterThan(2)
    expect(fixedFactsSchema.safeParse({ 'piet-de-proef': { other } }).success).toBe(true)
    expect(
      fixedFactsSchema.safeParse({ 'piet-de-proef': { other: [{ note: 'x', source: 'hint and Wikipedia' }] } }).success,
    ).toBe(true)
  })

  it('takes the numbers and names of the fixed facts', () => {
    const text =
      'In 2023 ging hij naar Voorbeeld Boys. Hij speelde 17 interlands voor Verzinland. ' +
      'Met Truus en 31 anderen. In 2024 won hij de Zilveren Schoen.'

    expect(check(text, { ...sheet, fixedFacts })).toEqual([])
    expect(check(text).length).toBeGreaterThan(5)
  })

  it('reports a fact of a match that is not on the sheet', () => {
    const matches = [{ ...fixedFacts.matches![0]!, date: '2021-02-18' }]

    expect(check('Hij speelde.', { ...sheet, fixedFacts: { matches } })).toEqual([
      'facts: the match of 2021-02-18 is not on the sheet',
    ])
  })

  it.each([
    ['a number', 'Hij speelde 93 wedstrijden.', 'the number "93"'],
    ['a number in words', 'Hij speelde veertien wedstrijden.', 'the number "veertien"'],
    ['a number of two words', 'Hij speelde tweeëntwintig wedstrijden.', 'the number "tweeëntwintig"'],
    ['an ordinal', 'Het was zijn zevende seizoen.', 'the number "zevende"'],
    ['a date', 'Op 12 april 2012 speelde hij.', 'the date "12 april 2012"'],
    ['a month', 'In juni 2012 speelde hij.', '"juni 2012" has no match'],
    ['a season', 'In 2019/20 speelde hij.', 'the season 2019/20'],
    ['a score', 'Het werd 2–2.', 'the score 2–2 is not on the sheet'],
    ['a score in the wrong order', 'Wij verloren met 5–0.', 'the home club first: 0–5'],
    ['a name', 'Daarna ging hij naar Ajax.', '"Ajax" is no name'],
    ['a name at the start of a sentence', 'Ajax haalde hem.', '"Ajax" is no name'],
  ])('reports %s', (_name, text, finding) => {
    expect(check(text)).toEqual([expect.stringContaining(finding)])
  })
})

describe('the rules of the introductions of #2553', () => {
  it('refuses a date to the day, also of a match on the sheet', () => {
    expect(check('Hij scoorde op 17 februari.')).toEqual([expect.stringContaining('is to the day')])
    expect(check('Hij scoorde in februari 2021.')).toEqual([])
  })

  it.each(['De verdediger', 'de doelman', 'De middenvelder', 'de aanvaller'])(
    'refuses "%s" right before a name',
    (words) => {
      expect(check(`Toen kwam ${words} Piet de Proef.`)).toEqual([expect.stringContaining('has no "de"')])
    },
  )

  it('takes a position with an adjective, without the article, or without a name', () => {
    expect(check('Verdediger Piet de Proef was de Deense middenvelder Piet. Hij was de doelman uit Testdorp.')).toEqual(
      [],
    )
  })

  it('takes what someone from his birthplace is called, and nobody else', () => {
    const born = { ...sheet, birthPlace: 'Brussel' }

    expect(check('Toen kwam Brusselaar Piet de Proef.', born)).toEqual([])
    expect(check('Toen kwam Brusselaar Piet de Proef.')).toEqual([expect.stringContaining('Brusselaar')])
  })

  it.each([
    'Zijn enige doelpunt viel in de 88e minuut.',
    'Zijn eerste twee doelpunten vielen in februari.',
    'Zijn enige competitiedoelpunt viel in februari.',
    'Zijn eerste en enige goal viel in februari.',
  ])('takes "%s" with every maker of our goals, and only then', (text) => {
    expect(check(text, { ...sheet, allScorers: true })).toEqual([])
    expect(check(text)).not.toEqual([])
  })

  it('takes no "eerste" of anything else with every maker of our goals', () => {
    expect(check('Zijn eerste wedstrijd was in februari.', { ...sheet, allScorers: true })).toEqual([
      expect.stringContaining(`"eerste" can't be said`),
    ])
  })

  it('takes his first season without every report, and no other first season', () => {
    expect(check('In zijn eerste seizoen speelde hij in de KNVB Beker.')).toEqual([])
    expect(check('Het was het eerste seizoen in de KNVB Beker.')).toEqual([
      expect.stringContaining(`"eerste" can't be said`),
    ])
  })

  it.each(['Keeper', 'Spits'])('takes "%s" before a name at the start of a sentence', (word) => {
    expect(check(`${word} Piet de Proef kwam.`)).toEqual([])
  })

  const finished: FactSheet = {
    ...sheet,
    seasons: [{ ...sheet.seasons[0]!, finish: { competition: 'Eerste divisie', position: 14 } }],
  }

  it('takes our place of a season from the sheet, with its league', () => {
    expect(check('Hij werd met ons veertiende in de Eerste divisie.', finished)).toEqual([])
    expect(check('Hij werd met ons veertiende in de Eerste divisie.').length).toBeGreaterThan(0)
    expect(check('Hij speelde veertien wedstrijden.', finished)).toEqual([expect.stringContaining('"veertien"')])
  })

  const fact = { note: 'Was aanvoerder', source: 'Wikipedia' as const }

  it('takes Wikipedia alone as a source, with the title of his article', () => {
    const facts = (value: object) => fixedFactsSchema.safeParse({ 'piet-de-proef': value }).success

    expect(facts({ article: 'Piet de Proef', other: [fact] })).toBe(true)
    expect(facts({ other: [fact] })).toBe(false)
    expect(facts({ article: 'Piet de Proef' })).toBe(false)
    expect(facts({ other: [{ ...fact, source: 'archive' }] })).toBe(true)
  })
})

describe('factsHashOf', () => {
  it('does not change with the order of the keys', () => {
    const reversed = Object.fromEntries(Object.entries(sheet).reverse()) as FactSheet

    expect(factsHashOf(reversed)).toBe(factsHashOf(sheet))
  })

  it('changes with a fact', () => {
    expect(factsHashOf(sheet)).toMatch(/^[0-9a-f]{64}$/u)
    expect(factsHashOf({ ...sheet, birthYear: 1990 })).not.toBe(factsHashOf(sheet))
    expect(
      factsHashOf({ ...sheet, fixedFacts: { prizes: [{ prize: 'Schoen', source: 'archive', year: 2024 }] } }),
    ).not.toBe(factsHashOf({ ...sheet, fixedFacts: { prizes: [{ prize: 'Schoen', source: 'archive', year: 2023 }] } }))
  })
})
