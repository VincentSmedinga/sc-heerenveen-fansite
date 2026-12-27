import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

import { footballBoxPages, readBoxCards } from './read-football-box.ts'

// Small copies of the real markup of the English page of 2009/10.

const fixture = readFileSync(new URL('./fixtures/wikipedia-season-cards-2009-10.wiki', import.meta.url), 'utf8')
const [page] = footballBoxPages('2009/10')

function read(text: string) {
  const found = readBoxCards(text, page!)

  if (found.kind === 'none') {
    throw new Error(found.reason)
  }

  return found
}

const row = (text: string, day: number, month: number) =>
  read(text).rows.find((one) => one.day === day && one.month === month)!

const cardsOf = (day: number, month: number) =>
  row(fixture, day, month).cards.map((card) => [card.kind, card.name, card.minute])

describe('readBoxCards', () => {
  it('reads our side of each block, with the competition and the Dutch name of the club', () => {
    expect(read(fixture).problems).toEqual([])
    expect(read(fixture).rows.map((one) => [one.competition, one.day, one.month, one.home, one.opponent])).toEqual([
      ['Johan Cruijff Schaal', 25, 7, false, 'AZ'],
      ['Eredivisie', 12, 9, true, 'FC Groningen'],
      ['KNVB Beker', 28, 10, true, 'RBC Roosendaal'],
      ['Europa League', 27, 8, true, 'PAOK Saloniki'],
    ])
    expect(cardsOf(25, 7)).toEqual([['geel', 'Breuer', 10]])
  })

  it('reads a sending off as a yellow card and a yellow-red one', () => {
    expect(cardsOf(12, 9)).toContainEqual(['geel', 'Dingsdag', 74])
    expect(cardsOf(12, 9)).toContainEqual(['geel-rood', 'Dingsdag', 90])
  })

  it('reads a card without a minute, a player off the pitch and added time', () => {
    expect(cardsOf(28, 10)).toEqual([['geel', 'Assaidi', null]])
    expect(cardsOf(27, 8)).toContainEqual(['geel', 'Đurić', 89])
    expect(row(fixture, 27, 8).cards.find((card) => card.name === 'Bak')).toMatchObject({
      minute: 90,
      stoppageMinutes: 5,
    })
  })

  it('reads a red card at once', () => {
    const text = fixture.replace('{{yel|10}}', '{{sent off|0|10}}')

    expect(row(text, 25, 7).cards).toMatchObject([{ kind: 'rood', minute: 10 }])
  })

  it('gives each player on one line his own card', () => {
    const text = fixture.replace('{{yel|10}}', '{{yel|10}}<br />[[Gerald Sibon|Sibon]] {{yel|20}}')

    expect(row(text, 25, 7).cards.map((card) => [card.name, card.minute])).toEqual([
      ['Breuer', 10],
      ['Sibon', 20],
    ])
  })

  it('leaves a row with a minute it does not know', () => {
    const text = fixture.replace('{{yel|10}}', '{{yel|early}}')

    expect(row(text, 25, 7)).toMatchObject({ cards: [], problem: expect.stringContaining('do not know') })
  })
})
