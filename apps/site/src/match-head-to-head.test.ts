import { beforeEach, describe, expect, it, vi } from 'vitest'

import { headToHeadOfMatch, incompleteNote, readMatchHeadToHead } from './match-head-to-head'
import { type CountableMatch, meetingsOf, missesMeetings, tallyOf } from './opponents'

const readings = vi.hoisted(() => ({
  clubPageAddress: vi.fn(),
  getClubPage: vi.fn(),
  getSourcePages: vi.fn(),
  getStandingsPlaces: vi.fn(),
}))

vi.mock('./opponents', async (importOriginal) => ({ ...(await importOriginal<object>()), ...readings }))

let nextId = 1

/** A match against the made-up club, played on the day, with the result `ours-theirs`. */
function match(day: string, result: null | string = '1-0', changes: Partial<CountableMatch> = {}) {
  const [goalsFor, goalsAgainst] = result === null ? [null, null] : result.split('-').map(Number)
  const year = Number(day.slice(0, 4))
  const start = Number(day.slice(5, 7)) >= 7 ? year : year - 1

  return {
    competition: 'Eredivisie',
    dataSource: 'wikipedia',
    goalsAgainst: goalsAgainst ?? null,
    goalsFor: goalsFor ?? null,
    id: nextId++,
    kickoffAt: null,
    matchDate: day,
    opponent: 'Testclub',
    penaltiesAgainst: null,
    penaltiesFor: null,
    season: `${start}/${String((start + 1) % 100).padStart(2, '0')}`,
    status: result === null ? 'result_unknown' : 'played',
    ...changes,
  } satisfies CountableMatch & { opponent: string }
}

/** Matches on the first of March of the years from 2001, with these results. */
const history = (...results: (null | string)[]) =>
  results.map((result, index) => match(`${2001 + index}-03-01`, result))

/** The card of the last of these matches. */
const cardOf = (results: (null | string)[], incomplete = false) => {
  const matches = history(...results)

  return headToHeadOfMatch(matches.at(-1) as CountableMatch, matches, 'Testclub', incomplete).content
}

describe('what the card counts (#2908)', () => {
  it('counts neither a later match nor one still to come, in all competitions', () => {
    const current = match('2005-03-01', '2-0')
    const matches = [
      match('2003-03-01', '0-1', { competition: 'KNVB Beker' }),
      match('2004-03-01', '1-1', { competition: 'Europa League' }),
      current,
      match('2006-03-01', '0-4'),
      match('2004-05-01', '0-0', { status: 'cancelled' }),
    ]
    const { content, counted } = headToHeadOfMatch(current, matches, 'Testclub', false)

    expect(content.tally).toEqual({ drawn: 1, lost: 1, won: 1 })
    expect(counted).toHaveLength(3)
    expect(content.sentence).toBe('Onze eerste zege op Testclub in 3 duels.')
  })

  it('counts a match the list of the club does not have yet', () => {
    const earlier = history('1-0')
    const current = match('2005-03-01', '2-0')

    expect(headToHeadOfMatch(current, earlier, 'Testclub', false).content.tally).toEqual({ drawn: 0, lost: 0, won: 2 })
  })

  it('counts a shoot-out as a win or a loss, as the page of the club does', () => {
    const matches = [
      match('2003-03-01', '1-1', { penaltiesAgainst: 3, penaltiesFor: 4 }),
      match('2004-03-01', '0-0', { penaltiesAgainst: 5, penaltiesFor: 4 }),
    ]
    const { content } = headToHeadOfMatch(matches[1] as CountableMatch, matches, 'Testclub', false)
    const club = tallyOf(meetingsOf(matches, 'all'))

    expect(content.tally).toEqual({ drawn: 0, lost: 1, won: 1 })
    expect(content.tally).toEqual({ drawn: club.drawn, lost: club.lost, won: club.won })
  })

  it('has the bar and no sentence when the result of an earlier match is unknown', () => {
    expect(cardOf(['1-0', null, '1-0', '1-0'])).toEqual({ note: undefined, tally: { drawn: 0, lost: 0, won: 3 } })
  })

  it('has nothing but the heading when the result of this match is unknown', () => {
    expect(cardOf(['1-0', null])).toEqual({})
  })
})

describe('the sentence about the result (#2908)', () => {
  it.each([
    [['1-0', '0-1', '2-1', '1-0'], 'Onze 3e zege op Testclub in 4 duels.'],
    [['0-1', '1-0'], 'Onze eerste zege op Testclub in 2 duels.'],
    [['1-1', '0-1', '2-2'], 'Ons 2e gelijkspel met Testclub in 3 duels.'],
    [['1-0', '2-2'], 'Ons eerste gelijkspel met Testclub in 2 duels.'],
    [['0-1', '1-0', '0-1'], 'Onze 2e nederlaag tegen Testclub in 3 duels.'],
    [['1-0', '0-1'], 'Onze eerste nederlaag tegen Testclub in 2 duels.'],
  ])('for %j says "%s"', (results, sentence) => {
    expect(cardOf(results).sentence).toBe(sentence)
  })

  it('says of a first meeting only that it is one, without bar or small line', () => {
    expect(cardOf(['1-0'])).toEqual({
      note: undefined,
      sentence: 'De eerste keer sinds 1990 dat we tegen Testclub speelden.',
    })
  })

  it('has the small line about what was counted', () => {
    expect(cardOf(['1-0', '1-0']).meta).toBe('Alle wedstrijden sinds 1990/91, tot en met deze.')
  })
})

describe('the extra line (#2908)', () => {
  const biggest = 'Zo ruim wonnen we niet eerder van Testclub.'

  it('says a bigger win than ever, after four meetings and an earlier win', () => {
    expect(cardOf(['1-0', '0-1', '2-1', '0-0', '3-0']).extra).toBe(biggest)
  })

  it('does not say it after fewer meetings, without an earlier win or for a margin we had', () => {
    expect(cardOf(['1-0', '0-1', '0-0', '3-0']).extra).not.toBe(biggest)
    expect(cardOf(['0-1', '0-1', '0-0', '0-0', '3-0']).extra).not.toBe(biggest)
    expect(cardOf(['3-0', '0-1', '2-1', '0-0', '3-0']).extra).toBeUndefined()
  })

  it('does not count a win after a shoot-out as a bigger win', () => {
    const matches = [
      ...history('1-0', '0-1', '2-1', '0-0'),
      match('2009-03-01', '3-0', { penaltiesAgainst: 1, penaltiesFor: 3 }),
    ]

    expect(headToHeadOfMatch(matches[4] as CountableMatch, matches, 'Testclub', false).content.extra).toBeUndefined()
  })

  it('says that a run of five without a win ends', () => {
    expect(cardOf(['1-0', '0-1', '0-0', '0-1', '1-1', '0-1', '1-0']).extra).toBe(
      'Na 5 duels zonder zege weer gewonnen.',
    )
    expect(cardOf(['1-0', '0-0', '0-1', '1-1', '0-1', '1-0']).extra).toBeUndefined()
  })

  it('says that a run of five without a defeat ends', () => {
    expect(cardOf(['0-1', '1-0', '0-0', '1-0', '1-1', '1-0', '0-1']).extra).toBe(
      'De eerste nederlaag na 5 duels zonder verlies.',
    )
  })

  it('says three wins in a row', () => {
    expect(cardOf(['0-1', '1-0', '1-0', '1-0']).extra).toBe('De 3e zege op rij.')
    expect(cardOf(['0-1', '1-0', '1-0']).extra).toBeUndefined()
  })

  it('says five meetings unbeaten, after a win or a draw', () => {
    expect(cardOf(['0-1', '1-0', '0-0', '1-0', '0-0', '0-0']).extra).toBe('Al 5 duels ongeslagen.')
    expect(cardOf(['0-1', '1-0', '0-0', '1-0', '0-0']).extra).toBeUndefined()
  })

  it('has none with our first win against the club', () => {
    expect(cardOf(['0-1', '0-1', '0-0', '0-1', '0-0', '5-0']).extra).toBeUndefined()
  })

  it('takes the first that fits: the bigger win, then the run that ends, then wins and unbeaten', () => {
    // A bigger win that also ends a run of five without a win.
    expect(cardOf(['1-0', '0-0', '0-0', '0-0', '0-0', '0-0', '4-0']).extra).toBe(biggest)
    // A run that ends, with a margin we had before.
    expect(cardOf(['1-0', '0-0', '0-0', '0-0', '0-0', '0-0', '1-0']).extra).toBe(
      'Na 5 duels zonder zege weer gewonnen.',
    )
    // Three wins in a row in a run without a defeat.
    expect(cardOf(['1-0', '0-0', '0-0', '1-0', '1-0', '1-0']).extra).toBe('De 3e zege op rij.')
  })
})

describe('a club against which we miss matches of 1991/92 (#2908)', () => {
  const table = [{ club: 'Testclub', competition: 'Eerste divisie' as const, season: '1991/92' }]
  const keys = new Set(['testclub'])
  const league = (day: string) => match(day, '1-0', { competition: 'Eerste divisie' })

  it('is one from that table without both league matches of the season', () => {
    expect(missesMeetings(table, keys, [league('1991-09-01')])).toBe(true)
    expect(missesMeetings(table, keys, [league('1991-09-01'), league('1992-03-01')])).toBe(false)
    expect(missesMeetings(table, new Set(['andereclub']), [])).toBe(false)
  })

  it('has the note and claims no first time', () => {
    expect(cardOf(['1-0'], true)).toEqual({ note: incompleteNote, sentence: undefined })
    expect(cardOf(['0-1', '1-0'], true)).toMatchObject({ note: incompleteNote, sentence: undefined })
    expect(cardOf(['1-0', '0-1', '2-1', '0-0', '3-0'], true).extra).toBeUndefined()
  })

  it('keeps the other sentences and the run that ends', () => {
    expect(cardOf(['1-0', '1-0'], true).sentence).toBe('Onze 2e zege op Testclub in 2 duels.')
    expect(cardOf(['1-0', '0-0', '0-0', '0-0', '0-0', '0-1'], true).extra).toBe(
      'De eerste nederlaag na 5 duels zonder verlies.',
    )
  })

  it('has no note on a match of before that season', () => {
    const current = match('1991-03-01')

    expect(headToHeadOfMatch(current, [current], 'Testclub', true).content.note).toBeUndefined()
  })
})

describe('readMatchHeadToHead (#2908)', () => {
  const page = (matches: CountableMatch[]) => ({
    club: { name: 'Testclub', otherNames: [] },
    matches,
    names: [],
    stadiums: [],
  })
  const current = match('2005-03-01')
  const earlier = match('2003-03-01')

  beforeEach(() => {
    for (const reading of Object.values(readings)) {
      reading.mockReset()
    }
    readings.clubPageAddress.mockResolvedValue('/tegenstanders/testclub')
    readings.getClubPage.mockResolvedValue(page([current, earlier]))
    readings.getStandingsPlaces.mockResolvedValue([])
    readings.getSourcePages.mockResolvedValue([{ season: '2002/03' }, { season: '1999/00' }])
  })

  it('gives the card with its link and the pages of the seasons it counts', async () => {
    const card = await readMatchHeadToHead(current, 'testclub')

    expect(card?.href).toBe('/tegenstanders/testclub')
    expect(card?.pages).toEqual([{ season: '2002/03' }])
    expect(card?.content.tally).toEqual({ drawn: 0, lost: 0, won: 2 })
  })

  it('gives the card without a link when the club has no page', async () => {
    readings.clubPageAddress.mockResolvedValue(undefined)
    readings.getClubPage.mockResolvedValue(undefined)

    const card = await readMatchHeadToHead(current, 'testclub')

    expect(card?.href).toBeUndefined()
    expect(card?.content.sentence).toBeDefined()
  })

  it('gives no card when there is nothing to show and the club has no page', async () => {
    readings.clubPageAddress.mockResolvedValue(undefined)
    readings.getClubPage.mockResolvedValue(undefined)

    expect(await readMatchHeadToHead(match('2005-03-01', null), 'testclub')).toBeUndefined()
  })

  it('gives no card, and logs why, when the club cannot be read', async () => {
    const logged = vi.spyOn(console, 'error').mockImplementation(() => {})

    readings.getClubPage.mockRejectedValue(new Error('verzonnen storing'))

    expect(await readMatchHeadToHead(current, 'testclub')).toBeUndefined()
    expect(logged).toHaveBeenCalledWith(expect.stringContaining('verzonnen storing'))
    logged.mockRestore()
  })

  it('gives no card for a match that was not played', async () => {
    expect(await readMatchHeadToHead({ ...current, status: 'scheduled' }, 'testclub')).toBeUndefined()
    expect(readings.getClubPage).not.toHaveBeenCalled()
  })
})
