import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

import { readSeasonCards } from './read-season-cards.ts'

// Small copies of the real markup of the pages of 2010/11, 2011/12 and 2013/14.

const fixture = (season: string) =>
  readFileSync(new URL(`./fixtures/wikipedia-season-cards-${season}.wiki`, import.meta.url), 'utf8')

function read(text: string) {
  const found = readSeasonCards(text)

  if (found.kind === 'none') {
    throw new Error(found.reason)
  }

  return found
}

const cardsOn = (season: string, day: number, month: number) =>
  read(fixture(season))
    .rows.find((row) => row.day === day && row.month === month)
    ?.cards.map((card) => [card.kind, card.name, card.minute, card.stoppageMinutes])

describe('readSeasonCards', () => {
  it('reads the league and the cup with the side and the club of each match', () => {
    const { problems, rows } = read(fixture('2010-11'))

    expect(problems).toEqual([])
    expect(rows.map((row) => [row.competition, row.day, row.month, row.home, row.opponent])).toContainEqual([
      'Eredivisie',
      27,
      10,
      false,
      'Ajax',
    ])
    expect(rows.filter((row) => row.competition === 'KNVB Beker')).toHaveLength(2)
    expect(rows.every((row) => row.problem === null)).toBe(true)
  })

  it('reads yellow and red cards with their minutes, also without a minute', () => {
    expect(cardsOn('2010-11', 27, 10)).toEqual([
      ['geel', 'Väyrynen', 25, null],
      ['geel', 'Koning', 34, null],
    ])
    expect(cardsOn('2010-11', 30, 1)).toEqual([
      ['geel', 'Väyrynen', 60, null],
      ['geel', 'Grindheim', 75, null],
      ['rood', 'Arnold Kruiswijk', 85, null],
    ])
    expect(cardsOn('2010-11', 21, 9)).toEqual([
      ['geel', 'Janmaat', null, null],
      ['geel', 'Väyrynen', null, null],
      ['geel', 'Svec', null, null],
    ])
    expect(cardsOn('2010-11', 14, 5)).toEqual([])
  })

  it('reads a second yellow card as a yellow card and then a yellow-red one', () => {
    expect(cardsOn('2011-12', 28, 8)?.filter(([, name]) => name === 'Zomer')).toEqual([
      ['geel', 'Zomer', 60, null],
      ['geel-rood', 'Zomer', 64, null],
    ])
  })

  it('reads added time, and a card with a remark and a footnote', () => {
    expect(cardsOn('2011-12', 24, 9)).toEqual([
      ['geel', 'Assaidi', 15, null],
      ['geel', 'Dost', 90, 2],
    ])
    expect(cardsOn('2011-12', 6, 8)?.at(-1)).toEqual(['rood', 'Elm', 85, null])
  })

  it('reads a header over two lines and a column after the cards', () => {
    expect(cardsOn('2013-14', 3, 8)).toEqual([
      ['rood', 'Dijks', 71, null],
      ['geel', 'Ziyech', 81, null],
    ])
    expect(cardsOn('2013-14', 23, 11)).toEqual([
      ['geel', 'De Roon', 7, null],
      ['rood', 'Van den Berg', 15, null],
    ])
  })

  it('reads the minutes of a red card with the first yellow card as its first parameter', () => {
    const text = fixture('2010-11').replace('{{Gele kaart|34}} [[Gerry Koning|Koning]]', '{{Rode kaart|33|78}} Koning')

    expect(
      read(text)
        .rows.find((row) => row.day === 27)
        ?.cards.slice(1),
    ).toMatchObject([
      { kind: 'geel', minute: 33 },
      { kind: 'geel-rood', minute: 78 },
    ])
  })

  it('names a cell it can not read and keeps the other rows', () => {
    const text = fixture('2010-11').replace('{{Gele kaart|25}} Väyrynen', 'geel: Väyrynen')
    const { rows } = read(text)

    expect(rows.find((row) => row.day === 27)).toMatchObject({ cards: [], problem: expect.stringContaining('geel') })
    expect(rows.find((row) => row.day === 30)?.cards).toHaveLength(3)
  })

  it('leaves the friendlies out', () => {
    const text = fixture('2010-11').replace('===KNVB beker===', '===Vriendschappelijk===')

    expect(read(text).rows).toEqual(read(fixture('2010-11')).rows.filter((row) => row.competition === 'Eredivisie'))
  })

  it.each([
    ['Europa League', 'Europa League'],
    ['Play-offs Europa League', 'Play-offs Europa League'],
    ['Play-offs', 'Play-offs Europa League'],
    ['Na competitie', 'Play-offs Europa League'],
  ])('reads the table under the heading %s as %s', (heading, competition) => {
    const text = fixture('2010-11').replace('===KNVB beker===', `===${heading}===`)
    const competitions = read(text).rows.map((row) => row.competition)

    expect(competitions.filter((one) => one !== 'Eredivisie')).toEqual([competition, competition])
  })

  it('says so when the page has no table with cards', () => {
    expect(readSeasonCards('== Wedstrijden ==\nNiets.')).toMatchObject({ kind: 'none' })
  })
})

describe('the cards of the page of 2008/09', () => {
  const cardsOf = (day: number, month: number) => cardsOn('2008-09', day, month)

  it('reads the players after each picture of a card, without a minute', () => {
    expect(read(fixture('2008-09')).problems).toEqual([])
    expect(cardsOf(22, 11)).toEqual([
      ['geel', 'Gerald Sibon', null, null],
      ['geel-rood', 'Väyrynen', null, null],
    ])
    // The row names no away club, and has a red and a yellow-red card list.
    expect(cardsOf(15, 11)).toEqual([
      ['geel', 'Breuer', null, null],
      ['geel', 'Švec', null, null],
      ['geel-rood', 'Popov', null, null],
    ])
    expect(cardsOf(19, 4)).toEqual([
      ['geel', 'Popov', null, null],
      ['geel', 'Smárason', null, null],
      ['rood', 'Janmaat', null, null],
    ])
  })

  it('reads the European table, with its flags, and a name after a line break', () => {
    const { rows } = read(fixture('2008-09'))

    expect(rows.find((row) => row.competition === 'UEFA Cup')).toMatchObject({
      home: false,
      opponent: 'Vitória Setúbal',
    })
    expect(cardsOf(18, 9)).toEqual([
      ['geel', 'Jong-a-Pin', null, null],
      ['geel', 'Pranjic', null, null],
      ['geel', 'Sibon', null, null],
    ])
    // A stray bar stands before the away club of 5 October.
    expect(rows.find((row) => row.day === 5 && row.month === 10)?.opponent).toBe('AFC Ajax')
    expect(cardsOf(7, 3)?.map(([, name]) => name)).toEqual(['Dinsdag', 'Jong-a-Pin', 'Bak Nielsen'])
  })

  it('leaves a row with a text after a picture that it does not know', () => {
    const text = fixture('2008-09').replace('[[Gerald Sibon]]<br />', '[[Gerald Sibon]] onbekend<br />')

    expect(read(text).rows.find((row) => row.day === 22 && row.month === 11)).toMatchObject({
      cards: [],
      problem: expect.stringContaining('do not know'),
    })
  })
})
