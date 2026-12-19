import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

import { type ReadLineup, readLineups } from './read-lineups.ts'

const page = (season: string) =>
  readFileSync(new URL(`./fixtures/wikipedia-lineups-${season}.wiki`, import.meta.url), 'utf8')

function matchesOf(season: string): ReadLineup[] {
  const read = readLineups(page(season))

  expect(read.kind).toBe('read')

  return read.kind === 'read' ? read.matches : []
}

/** A page with one match, with the line-up cell given. */
function pageWith(lineup: string, ours = '') {
  return [
    '== Wedstrijden ==',
    '===Eredivisie===',
    '{|',
    '|-',
    "| '''1e'''",
    "| '''sc Heerenveen'''",
    "| '''1 - 0'''",
    "| '''Testdorp'''",
    "| '''Opstelling sc Heerenveen:'''",
    '|-',
    "| ''za. 9 augustus 2014''",
    `| ${ours}`,
    '| 1 - 0',
    '|',
    `|${lineup}`,
    '|}',
  ].join('\n')
}

const eleven = 'Een; Twee, Drie, Vier, Vijf; Zes, Zeven, Acht; Negen, Tien, Elf'

function only(text: string) {
  const read = readLineups(text)

  return read.kind === 'read' ? read : { matches: [], problems: [read.reason] }
}

describe('readLineups (#2203)', () => {
  it('reads the day, the sides, the lines as the page writes them and the captain', () => {
    const [dordrecht, feyenoord] = matchesOf('2014-15')

    expect(dordrecht).toMatchObject({ day: 9, home: true, month: 8, opponent: 'FC Dordrecht' })
    expect(feyenoord).toMatchObject({ day: 15, home: false, month: 8, opponent: 'Feyenoord' })
    expect(dordrecht!.lines.map((line) => line.map((player) => player.name))).toEqual([
      ['Nordfeldt'],
      ['Marzo', 'Buijs', 'van Aken', 'Raitala'],
      ['de Roon', 'Ziyech', 'van den Berg'],
      ['Slagveer', 'Uth', 'Sinkgraven'],
    ])
    expect(
      dordrecht!.lines
        .flat()
        .filter((player) => player.captain)
        .map((player) => player.name),
    ).toEqual(['de Roon'])
  })

  it('reads the substitutions, with the player who went off', () => {
    const [dordrecht] = matchesOf('2014-15')

    expect(dordrecht!.substitutions.map((one) => [one.out, one.in.name, one.minute])).toEqual([
      ['Slagveer', 'Wildschut', 54],
      ['Uth', 'Dalgaard', 54],
      ['Sinkgraven', 'Thorsby', 75],
    ])
  })

  it('reads a sign before the minute, and a chain of substitutions, one after the other', () => {
    const [groningen] = matchesOf('2015-16')
    const chain = only(pageWith(`${eleven} (30' Invaller, 60' Vervanger) (80' Laatste)`))

    expect(groningen!.substitutions.map((one) => [one.out, one.in.name, one.minute])).toContainEqual([
      'St. Juste',
      'Otigba',
      46,
    ])
    expect(chain.matches[0]!.substitutions.map((one) => [one.out, one.in.name, one.minute])).toEqual([
      ['Elf', 'Invaller', 30],
      ['Invaller', 'Vervanger', 60],
      ['Vervanger', 'Laatste', 80],
    ])
  })

  it('reads added time', () => {
    const read = only(pageWith(`${eleven} (90+3' Invaller)`))

    expect(read.matches[0]!.substitutions).toMatchObject([{ minute: 90, stoppage: 3 }])
  })

  it('reads a yellow card, a second yellow card and a direct red card', () => {
    const [, feyenoord] = matchesOf('2014-15')
    const read = only(
      pageWith(`${eleven}\n\n{{Gele kaart|20}} Een <br /> {{Rode kaart|0|33}} Twee <br /> {{Rode kaart|0|}} Drie`),
    )

    expect(feyenoord!.cards).toEqual([
      { kind: 'geel', minute: 13, name: 'van den Berg', stoppage: null },
      { kind: 'geel-rood', minute: 60, name: 'van den Berg', stoppage: null },
    ])
    expect(read.matches[0]!.cards.map((card) => [card.kind, card.name, card.minute])).toEqual([
      ['geel', 'Een', 20],
      ['rood', 'Twee', 33],
      ['rood', 'Drie', null],
    ])
  })

  it('reads our missed penalties, and names those of the opponent', () => {
    const [, willem] = matchesOf('2015-16')
    const [, cup] = matchesOf('2016-17')

    expect(cup!.misses).toEqual([expect.objectContaining({ minute: 17, name: 'Reza Ghoochannejhad', saved: true })])
    expect(cup!.theirMisses).toEqual([])
    expect(willem!.misses).toEqual([])
    expect(willem!.theirMisses).toEqual([
      {
        minute: 88,
        name: 'Stijn Wuytens',
        playerPage: 'Stijn Wuytens',
        reason: 'gepakt',
        saved: true,
        stoppage: null,
      },
    ])
  })

  it('leaves out the friendlies, a match without a line-up and what follows the table', () => {
    const read = only(page('2016-17'))

    expect(read.matches.map((match) => match.opponent)).toEqual(['Roda JC', 'de Graafschap'])
    expect(read.problems).toEqual([])
  })

  it('names a line-up that is not eleven players, and a substitution it cannot read', () => {
    expect(only(pageWith('Een; Twee, Drie')).problems[0]).toContain('needs one keeper and eleven players')
    expect(only(pageWith(`${eleven} (Invaller)`)).problems[0]).toContain('a substitution cannot be read')
  })

  it('says that a page without line-ups has none', () => {
    expect(readLineups('== Wedstrijden ==\n===Eredivisie===\n')).toEqual({
      kind: 'none',
      reason: 'the page has no line-ups',
    })
  })
})
