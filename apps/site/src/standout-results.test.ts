import type { MatchStatus } from '@fansite/db/schema'

import { normaliseClubName } from '@fansite/db/clubs'
import { describe, expect, it } from 'vitest'

import { isStandout, type StandoutMatch, standoutMatchesOf, standoutRowsOf } from './standout-results'

describe('isStandout', () => {
  it('marks a win against a club 5 or more places above us, and not 4', () => {
    // We are 10th: the club at 6 is 4 above us, the club at 5 is 5 above us.
    expect(isStandout('win', 6, 10)).toBe(false)
    expect(isStandout('win', 5, 10)).toBe(true)
    expect(isStandout('win', 1, 10)).toBe(true)
  })

  it('marks a loss against a club 5 or more places below us, and not 4', () => {
    expect(isStandout('loss', 14, 10)).toBe(false)
    expect(isStandout('loss', 15, 10)).toBe(true)
    expect(isStandout('loss', 18, 10)).toBe(true)
  })

  it('marks a draw against a club 8 or more places above or below us, and not 7', () => {
    expect(isStandout('draw', 17, 10)).toBe(false)
    expect(isStandout('draw', 18, 10)).toBe(true)
    expect(isStandout('draw', 3, 10)).toBe(false)
    expect(isStandout('draw', 2, 10)).toBe(true)
  })

  it('never marks a win against a club below us or a loss against a club above us', () => {
    expect(isStandout('win', 15, 10)).toBe(false)
    expect(isStandout('loss', 5, 10)).toBe(false)
  })

  it('marks no win when we are first and no loss when we are last', () => {
    for (let theirs = 2; theirs <= 18; theirs++) {
      expect(isStandout('win', theirs, 1)).toBe(false)
    }

    for (let theirs = 1; theirs <= 17; theirs++) {
      expect(isStandout('loss', theirs, 18)).toBe(false)
    }
  })
})

/** A league match against `club`, at home or away, with our goals first. */
const match = (
  club: string,
  home: boolean,
  score: [number, number] | MatchStatus,
  keys: readonly string[] = [club],
): StandoutMatch => ({
  goalsAgainst: typeof score === 'string' ? null : score[1],
  goalsFor: typeof score === 'string' ? null : score[0],
  home,
  keys: new Set(keys.map(normaliseClubName)),
  status: typeof score === 'string' ? score : 'played',
})

// Six clubs, sc Heerenveen first.
const standings = [
  { club: 'sc Heerenveen', position: 1 },
  { club: 'Demo Boys', position: 2 },
  { club: 'Proefstad SV', position: 3 },
  { club: 'Voorbeeld United', position: 4 },
  { club: 'Testdorp FC', position: 5 },
  { club: 'N.E.C.', position: 6 },
]

const full = [
  match('Demo Boys', true, [2, 1]),
  match('Demo Boys', false, [0, 0]),
  match('Proefstad SV', true, [1, 3]),
  match('Proefstad SV', false, [2, 2]),
  match('Voorbeeld United', true, [0, 1]),
  match('Voorbeeld United', false, [3, 0]),
  match('Testdorp FC', true, [4, 0]),
  match('Testdorp FC', false, [1, 1]),
  // The standings write N.E.C., our matches NEC.
  match('NEC', true, [1, 2]),
  match('NEC', false, [2, 0]),
]

describe('standoutRowsOf', () => {
  it('has every club in the order of the standings, our own row at our place', () => {
    const rows = standoutRowsOf(standings, full)

    expect(rows?.map((row) => [row.position, row.club, row.own ?? false])).toEqual([
      [1, 'sc Heerenveen', true],
      [2, 'Demo Boys', false],
      [3, 'Proefstad SV', false],
      [4, 'Voorbeeld United', false],
      [5, 'Testdorp FC', false],
      [6, 'N.E.C.', false],
    ])
    expect(rows?.[0]).toEqual({ club: 'sc Heerenveen', own: true, position: 1 })
  })

  it('writes the score with the home club first, both at home and away', () => {
    const rows = standoutRowsOf(standings, full)

    // At home against Demo Boys we won 2–1; away at Voorbeeld United we won 3–0, which is 0–3.
    expect(rows?.[1]?.home).toEqual({ awayGoals: 1, homeGoals: 2 })
    expect(rows?.[3]?.away).toEqual({ awayGoals: 3, homeGoals: 0 })
  })

  it('links a club that the standings write in another way, N.E.C. to NEC', () => {
    expect(standoutRowsOf(standings, full)?.[5]).toEqual({
      away: { awayGoals: 2, homeGoals: 0 },
      club: 'N.E.C.',
      home: { awayGoals: 2, homeGoals: 1, standout: true },
      position: 6,
    })
  })

  it('marks by the rule, from our place: as first, a loss 5 places below us stands out', () => {
    const rows = standoutRowsOf(standings, full)
    const marked = rows?.flatMap((row) =>
      [row.home, row.away].filter((cell) => typeof cell === 'object' && cell.standout === true).map(() => row.club),
    )

    expect(marked).toEqual(['N.E.C.'])
  })

  it('has a card with matches still to play and one called off, which are never marked', () => {
    // We are last, so a draw 8 places above would count, but none of these has a score.
    const rows = standoutRowsOf(
      [
        { club: 'Demo Boys', position: 1 },
        ...Array.from({ length: 8 }, (_, index) => ({ club: `Club ${index}`, position: index + 2 })),
        { club: 'sc Heerenveen', position: 10 },
      ],
      [
        match('Demo Boys', true, 'scheduled'),
        match('Demo Boys', false, 'cancelled'),
        ...Array.from({ length: 8 }, (_, index) => [
          match(`Club ${index}`, true, 'postponed'),
          match(`Club ${index}`, false, 'scheduled'),
        ]).flat(),
      ],
    )

    expect(rows?.[0]).toEqual({ away: 'not-played', club: 'Demo Boys', home: 'to-play', position: 1 })
    expect(rows?.[1]).toEqual({ away: 'to-play', club: 'Club 0', home: 'to-play', position: 2 })
  })

  it('has no card when a club of the standings misses a match', () => {
    expect(standoutRowsOf(standings, full.slice(0, -1))).toBeUndefined()
  })

  it('has no card when a match belongs to no club of the standings', () => {
    expect(standoutRowsOf(standings, [...full, match('Oefenveld AFC', true, [1, 0])])).toBeUndefined()
  })

  it('has no card when a club has two matches at home', () => {
    expect(standoutRowsOf(standings, [...full.slice(0, -1), match('NEC', true, [0, 0])])).toBeUndefined()
  })

  it('has no card without the standings, or without our own row in them', () => {
    expect(standoutRowsOf([], full)).toBeUndefined()
    expect(standoutRowsOf(standings.slice(1), full)).toBeUndefined()
  })

  it('has no card when two rows claim the same matches', () => {
    const twice = [...standings, { club: 'NEC', position: 7 }]

    expect(standoutRowsOf(twice, full)).toBeUndefined()
  })
})

describe('the standings with the name of a list', () => {
  // Heracles '74 in the stand of 1991/92 and SC Heracles '74 in the matches: the list of the
  // club says Heracles Almelo for both seasons, and the standings show it.
  const clubs = [
    { name: "SC Heracles '74", otherNames: ['Heracles Almelo', "Heracles '74"], slug: 'heracles-74' },
    { name: 'Oefenstad', otherNames: [], slug: 'oefenstad' },
  ]
  const base = { goalsAgainst: 0, goalsFor: 1, home: true, status: 'played' as const }
  const all = [
    {
      ...base,
      clubName: "SC Heracles '74",
      clubSlug: 'heracles-74',
      competition: 'Eredivisie',
      opponent: "Heracles '74",
      season: '1991/92',
    },
    {
      ...base,
      clubName: "SC Heracles '74",
      clubSlug: 'heracles-74',
      competition: 'Eredivisie',
      home: false,
      opponent: "SC Heracles '74",
      season: '1991/92',
    },
    {
      ...base,
      clubName: 'Oefenstad',
      clubSlug: 'oefenstad',
      competition: 'Eredivisie',
      opponent: 'Oefenstad',
      season: '1991/92',
    },
    {
      ...base,
      clubName: 'Oefenstad',
      clubSlug: 'oefenstad',
      competition: 'Eredivisie',
      home: false,
      opponent: 'Oefenstad',
      season: '1991/92',
    },
  ]

  it('finds the matches of a club whose row has the name of its list', () => {
    const rows = standoutRowsOf(
      [
        { club: 'sc Heerenveen', position: 1 },
        { club: 'Heracles Almelo', position: 2 },
        { club: 'Oefenstad', position: 3 },
      ],
      standoutMatchesOf('1991/92', 'Eredivisie', all, clubs),
    )

    expect(rows?.map((row) => row.club)).toEqual(['sc Heerenveen', 'Heracles Almelo', 'Oefenstad'])
    expect(rows?.[1]).toMatchObject({ home: { awayGoals: 0, homeGoals: 1 } })
  })
})

describe('standoutMatchesOf', () => {
  const base = { clubName: null, clubSlug: null, goalsAgainst: 0, goalsFor: 1, home: true, status: 'played' as const }
  const all = [
    {
      ...base,
      clubName: 'Excelsior',
      clubSlug: 'excelsior',
      competition: 'Eredivisie',
      opponent: 'Excelsior',
      season: '2025/26',
    },
    {
      ...base,
      clubName: 'Excelsior',
      clubSlug: 'excelsior',
      competition: 'Eredivisie',
      opponent: 'SBV Excelsior',
      season: '2003/04',
    },
    {
      ...base,
      clubName: 'Excelsior',
      clubSlug: 'excelsior',
      competition: 'KNVB Beker',
      opponent: 'Excelsior',
      season: '2025/26',
    },
    { ...base, competition: 'Eredivisie', opponent: 'Zonder Club', season: '2025/26' },
  ]
  const clubs = [{ name: 'Excelsior', otherNames: ['Excelsior Rotterdam'], slug: 'excelsior' }]

  it('keeps only the league matches of the season', () => {
    expect(standoutMatchesOf('2025/26', 'Eredivisie', all, clubs)).toHaveLength(2)
  })

  it('gives a match every name of its club: the name, the other spellings and every opponent', () => {
    const [excelsior] = standoutMatchesOf('2025/26', 'Eredivisie', all, clubs)

    expect([...(excelsior?.keys ?? [])].sort()).toEqual(['excelsior', 'excelsiorrotterdam', 'sbvexcelsior'])
  })

  it('gives a match without a club only its own opponent', () => {
    const [, other] = standoutMatchesOf('2025/26', 'Eredivisie', all, clubs)

    expect([...(other?.keys ?? [])]).toEqual(['zonderclub'])
  })
})
