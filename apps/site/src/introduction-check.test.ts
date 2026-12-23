import { describe, expect, it } from 'vitest'

import { checkIntroduction } from './introduction-check'
import { factsHashOf, type FactSheet } from './player-fact-sheet'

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
  seasons: [
    { goals: 1, matches: 1, missingReports: 3, season: '2020/21', shirtNumber: 6, source: 'some-lineups', starts: 1 },
  ],
  totals: { goals: 1, matches: 21, seasons: 1, starts: 1 },
}

const summary = 'Piet de Proef speelde in 2020/21 voor sc Heerenveen.'
const check = (text: string, of = sheet) => checkIntroduction(of, { summary, text })

describe('checkIntroduction', () => {
  it('finds nothing in a text that keeps to the sheet', () => {
    expect(
      check(
        'De Deense middenvelder uit Testdorp scoorde op 11 april 2012 drie keer voor FC Voorbeeld en wij verloren met 0–5. ' +
          'Bijna negen jaar later droeg De Proef nummer 6. In de kwartfinale van de KNVB Beker tegen Testclub maakte hij in de 88e minuut de 4–3. ' +
          'Zijn 21 wedstrijden begonnen in februari 2021, in het seizoen 2020/21, en in de eerste helft niet eerder.',
      ),
    ).toEqual([])
  })

  it('takes a written number or a plain word at the start of a sentence for no name', () => {
    expect(check('Zeker. Eenentwintig wedstrijden. Verdediger was hij niet.')).toEqual([])
  })

  it('counts our goals and matches per opponent', () => {
    const twice = { ...sheet.matches[0]!, date: '2021-02-20', goals: ['1', '2', '3', '4'] }
    const of = { ...sheet, matches: [...sheet.matches, twice] }

    expect(check('Tegen Testclub maakte hij vijf keer een doelpunt.', of)).toEqual([])
  })

  it('refuses "eerst" without every report', () => {
    expect(check('Toen scoorde hij voor het eerst.')).toEqual([expect.stringContaining('"eerst" can\'t be said')])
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
    ['"eerste" with reports missing', 'Het was zijn eerste doelpunt.', '"eerste" can\'t be said'],
    ['"nooit" with reports missing', 'Hij verloor nooit.', '"nooit" can\'t be said'],
  ])('reports %s', (_name, text, finding) => {
    expect(check(text)).toEqual([expect.stringContaining(finding)])
  })

  it('allows "eerste" when we have every report', () => {
    expect(check('Het was zijn eerste doelpunt.', { ...sheet, allReports: true })).toEqual([])
  })

  it('asks the sentence for search engines to name sc Heerenveen and not to say "we"', () => {
    expect(checkIntroduction(sheet, { summary: 'Piet speelde bij ons.', text: '' })).toEqual([
      'summary: does not name "sc Heerenveen"',
      'summary: says "we" or "ons"',
    ])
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
  })
})
