import { describe, expect, it } from 'vitest'

import type { LinkableGoal, LinkablePlayer } from './link-players.ts'

import { isGoalOfOurPlayer, keepSpelledLinks, playerLinker } from './link-players.ts'

const squad: LinkablePlayer[] = [
  { id: 1, sourceName: 'Luca Oyen', wikipediaPage: 'Luca Oyen' },
  { id: 2, sourceName: 'Jacob Trenskow', wikipediaPage: 'Jacob Trenskow' },
  { id: 3, sourceName: 'Jan Paul van Hecke', wikipediaPage: 'Jan Paul van Hecke' },
  { id: 4, sourceName: 'Roberts Uldrikis', wikipediaPage: 'Roberts Uldriķis' },
  { id: 5, sourceName: 'Pim Verbeek', wikipediaPage: 'Pim Verbeek (voetballer, 1999)' },
  { id: 6, sourceName: 'Dinho', wikipediaPage: null },
]

const goal = (player: string, playerPage: null | string = null, rest: Partial<LinkableGoal> = {}): LinkableGoal => ({
  ours: true,
  ownGoal: false,
  player,
  playerPage,
  ...rest,
})

describe('a player whose person has another name (#1697)', () => {
  const link = playerLinker([
    { id: 1, name: 'Jan Nieuwman', sourceName: 'Jan Oudman', wikipediaPage: null },
    { id: 2, name: 'Piet Proef', sourceName: 'Piet Proef', wikipediaPage: null },
  ])
  const goal = (player: string) => ({ ours: true, ownGoal: false, player, playerPage: null })

  it('is found by the name of the source and by the name of the person, whole or surname', () => {
    expect(['Jan Oudman', 'Oudman', 'Jan Nieuwman', 'Nieuwman'].map((name) => link(goal(name)))).toEqual([1, 1, 1, 1])
    expect(link(goal('Proef'))).toBe(2)
  })
})

describe('a spelling on a profile (#2398)', () => {
  const players: LinkablePlayer[] = [
    { id: 1, personId: 10, sourceName: 'Jan Jansen', wikipediaPage: null },
    { id: 2, personId: 11, sourceName: 'Piet Peters', wikipediaPage: null },
  ]
  const spelled = new Map([['johnny jansen', new Set([10])]])

  it('places a goal with the spelling on the player', () => {
    expect(playerLinker(players, spelled)(goal('Johnny Jansen'))).toBe(1)
  })

  it('places no goal when the goal is of another person, or two fit', () => {
    expect(playerLinker(players, spelled)(goal('Johnny Jansen', null, { personId: 99 }))).toBeNull()
    expect(playerLinker(players, new Map([['johnny jansen', new Set([10, 11])]]))(goal('Johnny Jansen'))).toBeNull()
  })
})

describe('a goal that a spelling placed, read again (#2398)', () => {
  const players: LinkablePlayer[] = [{ id: 1, personId: 10, sourceName: 'Jan Jansen', wikipediaPage: null }]
  const ever = new Map([['johnny jansen', new Set([10])]])
  const stored = [{ ours: true, ownGoal: false, playerId: 1, sourceName: 'Johnny Jansen' }]

  it('keeps its player when the spelling is gone, and makes no new link', () => {
    const link = keepSpelledLinks(playerLinker(players), players, ever, stored)

    expect(link(goal('Johnny Jansen'))).toBe(1)
    expect(keepSpelledLinks(playerLinker(players), players, ever, [])(goal('Johnny Jansen'))).toBeNull()
  })
})

describe('the goals of our players', () => {
  it.each([
    ['a goal of sc Heerenveen', { ours: true, ownGoal: false }, true],
    ['an own goal listed under the opponent, of a player of ours', { ours: false, ownGoal: true }, true],
    ['a goal of the opponent', { ours: false, ownGoal: false }, false],
    ['an own goal of an opponent, listed under sc Heerenveen', { ours: true, ownGoal: true }, false],
  ])('are told from %s', (_name, goal, expected) => {
    expect(isGoalOfOurPlayer(goal)).toBe(expected)
  })
})

describe('linking a goal to a player', () => {
  const link = playerLinker(squad)

  describe('0. by the person of the link', () => {
    const withPersons = playerLinker([
      { id: 1, personId: 10, sourceName: 'Alfreð Finnbogason', wikipediaPage: 'Alfreð Finnbogason' },
      { id: 2, personId: 20, sourceName: 'Filip Đuričić', wikipediaPage: 'Filip Đuričić' },
      { id: 3, personId: 30, sourceName: 'Bram Jansen', wikipediaPage: 'Bram Jansen' },
      { id: 4, personId: 30, sourceName: 'Bram Jansen Junior', wikipediaPage: 'Bram Jansen (2)' },
    ])

    it('finds the player whose person the goal has, when the title is a redirect to his page', () => {
      expect(withPersons(goal('Finnbogason', 'Alfred Finnbogason', { personId: 10 }))).toBe(1)
      expect(withPersons(goal('Djuricic', 'Filip Djuričić', { personId: 20 }))).toBe(2)
    })

    it('goes before the page and the name: the person of the goal wins over a name that fits another', () => {
      expect(withPersons(goal('Finnbogason', 'Filip Đuričić', { personId: 10 }))).toBe(1)
    })

    it('falls back on the page and the name when the goal has no person, or a person nobody has', () => {
      expect(withPersons(goal('Finnbogason', 'Alfreð Finnbogason', { personId: null }))).toBe(1)
      expect(withPersons(goal('Finnbogason', 'Alfreð Finnbogason'))).toBe(1)
      expect(withPersons(goal('Onbekend', 'Onbekende titel', { personId: 99 }))).toBeNull()
      expect(withPersons(goal('Filip Đuričić', null, { personId: 99 }))).toBe(2)
    })

    it('does not tell two players of one person apart, so it leaves the choice to the page and the name', () => {
      expect(withPersons(goal('Jansen', 'Bram Jansen (2)', { personId: 30 }))).toBe(4)
      expect(withPersons(goal('Onbekend', 'Titel die niemand heeft', { personId: 30 }))).toBeNull()
    })

    it('links no goal that is not of a player of ours', () => {
      expect(withPersons(goal('Finnbogason', null, { ours: false, personId: 10 }))).toBeNull()
    })
  })

  describe('1. by the page of the link', () => {
    it('finds the player whose page the goal links to', () => {
      expect(link(goal('Oyen', 'Luca Oyen'))).toBe(1)
    })

    it('finds the player when the name in the goal is not his name at all', () => {
      expect(link(goal('Uldrikis', 'Roberts Uldriķis'))).toBe(4)
      expect(link(goal('Verbeek', 'Pim Verbeek (voetballer, 1999)'))).toBe(5)
    })

    it('does not care about capitals and accents in the page', () => {
      expect(link(goal('Uldrikis', 'roberts uldrikis'))).toBe(4)
    })

    it('goes before the name: the page of a player wins over a name that fits another', () => {
      expect(link(goal('Trenskow', 'Luca Oyen'))).toBe(1)
    })
  })

  describe('2. by the full name', () => {
    it('finds the player whose full name is in the goal, without a link', () => {
      expect(link(goal('Luca Oyen'))).toBe(1)
      expect(link(goal('Jan Paul van Hecke'))).toBe(3)
    })

    it('finds him when the page is one we do not know, such as a redirect', () => {
      expect(link(goal('Luca Oyen', 'Luca Oyen (voetballer)'))).toBe(1)
    })

    it('does not care about capitals and accents', () => {
      expect(link(goal('roberts uldriķis'))).toBe(4)
    })

    it('finds a player of one name', () => {
      expect(link(goal('Dinho'))).toBe(6)
    })
  })

  describe('3. by the surname, when only one player has it', () => {
    it('finds the player whose name ends in the name of the goal', () => {
      expect(link(goal('Oyen'))).toBe(1)
      expect(link(goal('Trenskow', 'Jacob Trenskow (voetballer)'))).toBe(2)
    })

    it('finds a surname of more than one word, and one that is written with a capital', () => {
      expect(link(goal('Van Hecke'))).toBe(3)
      expect(link(goal('van Hecke'))).toBe(3)
    })

    it('takes the last words of a name, and not a part of a word or the first name', () => {
      expect(link(goal('Hecke'))).toBe(3)
      expect(link(goal('ecke'))).toBeNull()
      expect(link(goal('Luca'))).toBeNull()
    })

    it('does not guess when two players have the surname, not even when one has left the squad', () => {
      const twins = playerLinker([
        ...squad,
        { id: 7, sourceName: 'Bram Jansen', wikipediaPage: 'Bram Jansen' },
        { id: 8, sourceName: 'Kees Jansen', wikipediaPage: null },
      ])

      expect(twins(goal('Jansen'))).toBeNull()
      expect(twins(goal('Jansen', 'Pagina die niemand heeft'))).toBeNull()
    })

    it('still links two players with the same surname by their pages or their full names', () => {
      const twins = playerLinker([
        { id: 7, sourceName: 'Bram Jansen', wikipediaPage: 'Bram Jansen' },
        { id: 8, sourceName: 'Kees Jansen', wikipediaPage: 'Kees Jansen' },
      ])

      expect(twins(goal('Jansen', 'Bram Jansen'))).toBe(7)
      expect(twins(goal('Jansen', 'Kees Jansen'))).toBe(8)
      expect(twins(goal('Kees Jansen'))).toBe(8)
    })
  })

  describe('4. otherwise nobody', () => {
    it('gives null for a name no player has', () => {
      expect(link(goal('Onbekend'))).toBeNull()
      expect(link(goal('Onbekend', 'Een Onbekende'))).toBeNull()
    })

    it('gives null for a squad without players', () => {
      expect(playerLinker([])(goal('Oyen', 'Luca Oyen'))).toBeNull()
    })
  })

  describe('the goals that are not of our players', () => {
    it('leaves a goal of the opponent alone, also when a player of ours has the name', () => {
      expect(link(goal('Oyen', 'Luca Oyen', { ours: false }))).toBeNull()
    })

    it('leaves an own goal of an opponent alone, listed under sc Heerenveen', () => {
      expect(link(goal('Oyen', 'Luca Oyen', { ownGoal: true }))).toBeNull()
    })

    it('links an own goal of a player of ours, listed under the opponent', () => {
      expect(link(goal('Oyen', 'Luca Oyen', { ours: false, ownGoal: true }))).toBe(1)
    })
  })
})
