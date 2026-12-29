import type { PublicClubMatch } from '@fansite/db/queries'

import { describe, expect, it } from 'vitest'

import { headToHeadOfPreview } from './preview-head-to-head'

let id = 0

/** A played away match in the Eredivisie, unless `more` says otherwise. */
function match(ours: null | number, theirs: null | number, more: Partial<PublicClubMatch> = {}): PublicClubMatch {
  id += 1

  return {
    afterNinetyAgainst: null,
    afterNinetyFor: null,
    attendance: null,
    competition: 'Eredivisie',
    dataSource: 'wikipedia',
    dateText: null,
    extraTime: false,
    goals: [],
    goalsAgainst: theirs,
    goalsFor: ours,
    home: false,
    id,
    kickoffAt: null,
    matchDate: '2025-02-01',
    neutral: false,
    note: null,
    opponent: 'Testclub',
    penaltiesAgainst: null,
    penaltiesFor: null,
    round: `Speelronde ${id}`,
    season: '2024/25',
    stadium: null,
    status: 'played',
    ...more,
  }
}

const win = (more?: Partial<PublicClubMatch>) => match(2, 0, more)
const draw = (more?: Partial<PublicClubMatch>) => match(1, 1, more)
const loss = (more?: Partial<PublicClubMatch>) => match(0, 1, more)

const away = { home: false, neutral: false }
const home = { home: true, neutral: false }

const card = (matches: PublicClubMatch[], next = away, incomplete = false) =>
  headToHeadOfPreview(matches, next, 'Testclub', incomplete)?.content

describe('headToHeadOfPreview', () => {
  it('counts every played match so far, at home, away and on neutral ground', () => {
    const content = card([
      match(null, null, { status: 'scheduled' }),
      win({ home: true }),
      draw(),
      loss({ competition: 'KNVB Beker', neutral: true }),
      match(3, 0, { status: 'cancelled' }),
    ])

    expect(content?.tally).toEqual({ drawn: 1, lost: 1, won: 1 })
    expect(content?.sentence).toBe('Tot nu toe 1 zege op Testclub in 3 duels.')
  })

  it('counts a match decided on penalties as a win or a loss', () => {
    const content = card([
      match(1, 1, { penaltiesAgainst: 3, penaltiesFor: 4 }),
      match(0, 0, { penaltiesAgainst: 5, penaltiesFor: 4 }),
    ])

    expect(content?.tally).toEqual({ drawn: 0, lost: 1, won: 1 })
  })

  it.each([
    [[win(), win(), loss()], 'Tot nu toe 2 zeges op Testclub in 3 duels.'],
    [[win()], 'Tot nu toe 1 zege op Testclub in 1 duel.'],
    [[draw(), loss()], 'Tot nu toe nog geen zege op Testclub in 2 duels.'],
  ])('says how it went until now, and nothing about what a win would mean', (matches, sentence) => {
    expect(card(matches)?.sentence).toBe(sentence)
  })

  it.each([
    ['three wins in a row', [win(), win(), win(), loss()], '3 zeges op rij.'],
    ['two wins in a row', [win(), win(), loss()], undefined],
    ['wins before unbeaten', [win(), win(), win(), draw(), draw()], '3 zeges op rij.'],
    ['five unbeaten', [draw(), win(), draw(), draw(), win(), loss()], 'Al 5 duels ongeslagen.'],
    ['four unbeaten', [draw(), draw(), draw(), win(), loss()], undefined],
    ['five without a win', [loss(), draw(), loss(), loss(), loss(), win()], 'Al 5 duels wonnen we niet van Testclub.'],
    ['four without a win', [loss(), loss(), loss(), loss(), win()], undefined],
    ['unbeaten before without a win', [draw(), draw(), draw(), draw(), draw()], 'Al 5 duels ongeslagen.'],
  ])('has the extra line of a run that is still going: %s', (_, matches, extra) => {
    expect(card(matches)?.extra).toBe(extra)
  })

  it.each([
    [away, [win(), loss(), win({ home: true })], 'Uit: 1 zege in 2 duels.'],
    [home, [win({ home: true }), win({ home: true }), loss()], 'Thuis: 2 zeges in 2 duels.'],
    [home, [loss({ home: true }), win()], 'Thuis: nog geen zege in 1 duel.'],
    [home, [win()], ''],
    [{ home: true, neutral: true }, [win({ home: true })], ''],
    [away, [win({ neutral: true })], ''],
  ])('adds the record on the side of the match to come (%o)', (next, matches, side) => {
    expect(card(matches, next)?.meta).toBe(['Alle wedstrijden sinds 1990/91.', side].filter(Boolean).join(' '))
  })

  it('says that we never played the club, with no bar and nothing else', () => {
    expect(headToHeadOfPreview([match(null, null, { status: 'scheduled' })], away, 'Testclub', false)).toEqual({
      content: { sentence: 'Sinds 1990 speelden we niet eerder tegen Testclub.' },
      counted: [],
    })
  })

  it('has the bar and the counts only, when an earlier result is unknown', () => {
    const content = card([win(), match(null, null, { status: 'result_unknown' })])

    expect(content).toEqual({ note: undefined, tally: { drawn: 0, lost: 0, won: 1 } })
  })

  it('says nothing about a first time without a result that we know', () => {
    expect(card([match(null, null, { status: 'result_unknown' })])).toEqual({ sentence: undefined })
  })

  describe('with matches of 1991/92 missing', () => {
    const note = 'Van 1991/92 missen we wedstrijden.'

    it('keeps the lines about what did happen', () => {
      const content = card([win(), win(), win()], away, true)

      expect(content).toMatchObject({
        extra: '3 zeges op rij.',
        meta: 'Alle wedstrijden sinds 1990/91. Uit: 3 zeges in 3 duels.',
        note,
        sentence: 'Tot nu toe 3 zeges op Testclub in 3 duels.',
      })
    })

    it('leaves out every "nog geen zege"', () => {
      const content = card([draw(), loss()], away, true)

      expect(content).toEqual({
        meta: 'Alle wedstrijden sinds 1990/91.',
        note,
        tally: { drawn: 1, lost: 1, won: 0 },
      })
    })

    it('has no card for a club without a known match', () => {
      expect(card([], away, true)).toBeUndefined()
    })
  })
})
