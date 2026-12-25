import { listOldAcquaintanceRows } from '@fansite/db/old-acquaintances'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { getOldAcquaintances, oldAcquaintancesOf } from './old-acquaintances'
import { loadPlayerSeasonFacts } from './player-seasons'

// The card "Oude bekenden" (#2586). The people and clubs are made up.
vi.mock('@fansite/db/old-acquaintances', () => ({ listOldAcquaintanceRows: vi.fn() }))
vi.mock('./database', () => ({ getDatabase: () => ({ db: {} }) }))
vi.mock('./player-seasons', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  loadPlayerSeasonFacts: vi.fn(),
}))

type Row = Awaited<ReturnType<typeof listOldAcquaintanceRows>>[number]

const now = new Date('2027-01-05T12:00:00Z')

const row = (id: number, given: string, family: string, season: string, values: Partial<Row> = {}): Row => ({
  clubPage: 'Testdorp FC',
  person: {
    birthDate: null,
    deathDate: null,
    familyName: family,
    familyNamePrefix: null,
    givenName: given,
    id,
    name: `${given} ${family}`,
    slug: `${given}-${family}`.toLowerCase(),
    wikidataReadAt: null,
    wikipediaPage: null,
  } as Row['person'],
  readAt: new Date('2027-01-01T12:00:00Z'),
  season,
  sourceName: `${given.charAt(0)}. ${family}`,
  ...values,
})

const goals = (known: Record<number, number>) => (id: number) => known[id]

describe('oldAcquaintancesOf', () => {
  it('gives no card without a player', () => {
    expect(oldAcquaintancesOf([], goals({}), now)).toBeUndefined()
  })

  it('shows one player with his own name, his page, his years and his goals', () => {
    const card = oldAcquaintancesOf(
      [row(1, 'Jan', 'Oud', '2018/19'), row(1, 'Jan', 'Oud', '2017/18')],
      goals({ 1: 2 }),
      now,
    )

    expect(card?.players).toEqual([
      { facts: '2017–2019 · 2 doelpunten', href: '/spelers/jan-oud', key: '1', rest: 'Jan', surname: 'Oud' },
    ])
    expect(card?.seasons).toEqual(['2017/18', '2018/19'])
    expect(card?.article).toEqual({ readAt: new Date('2027-01-01T12:00:00Z'), title: 'Testdorp FC' })
  })

  it('writes one goal in the singular and leaves out none and an unknown number', () => {
    const card = oldAcquaintancesOf(
      [row(1, 'An', 'Een', '2020/21'), row(2, 'Bo', 'Nul', '2019/20'), row(3, 'Cas', 'Niet', '2007/08')],
      goals({ 1: 1, 2: 0 }),
      now,
    )

    expect(card?.players.map((player) => player.facts)).toEqual(['2020/21 · 1 doelpunt', '2019/20', '2007/08'])
  })

  it('puts who was with us last first, then by surname, with two periods apart', () => {
    const card = oldAcquaintancesOf(
      [
        row(1, 'Piet', 'Zand', '2022/23'),
        row(2, 'Klaas', 'Berg', '2022/23'),
        row(3, 'Henk', 'Aal', '2010/11'),
        row(4, 'Sem', 'Dal', '2025/26'),
        row(4, 'Sem', 'Dal', '2015/16'),
        row(4, 'Sem', 'Dal', '2014/15'),
      ],
      goals({}),
      now,
    )

    expect(card?.players.map((player) => player.surname)).toEqual(['Dal', 'Berg', 'Zand', 'Aal'])
    expect(card?.players[0]?.facts).toBe('2014–2016, 2025/26')
  })

  it('gives no card for a squad read longer than 28 days ago', () => {
    const rows = (readAt: string) => [row(1, 'Jan', 'Oud', '2018/19', { readAt: new Date(readAt) })]

    expect(oldAcquaintancesOf(rows('2026-12-08T12:00:00Z'), goals({}), now)).toBeDefined()
    expect(oldAcquaintancesOf(rows('2026-12-08T11:59:59Z'), goals({}), now)).toBeUndefined()
  })
})

describe('getOldAcquaintances', () => {
  const facts = (unknownScorers: number) => ({
    goals: [{ season: '2007/08' }, { season: '2007/08' }],
    matchCounts: [{ played: 34, season: '2007/08', unknownScorers }],
    players: [{ season: '2007/08' }],
  })

  beforeEach(() => {
    vi.mocked(loadPlayerSeasonFacts).mockReset()
  })

  it('takes the goals of the page of the player, and none when a scorer is unknown', async () => {
    vi.mocked(listOldAcquaintanceRows).mockResolvedValue([row(1, 'Jan', 'Oud', '2007/08')])
    vi.mocked(loadPlayerSeasonFacts).mockResolvedValue(facts(0) as never)

    expect((await getOldAcquaintances('volledig', now))?.players[0]?.facts).toBe('2007/08 · 2 doelpunten')

    vi.mocked(loadPlayerSeasonFacts).mockResolvedValue(facts(1) as never)

    expect((await getOldAcquaintances('onvolledig', now))?.players[0]?.facts).toBe('2007/08')
  })
})
