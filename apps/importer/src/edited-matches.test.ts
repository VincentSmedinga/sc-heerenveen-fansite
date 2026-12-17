import type { FactsFields, GoalFields } from '@fansite/db/match-edits'

import { describe, expect, it } from 'vitest'

import { isSameName, judgeFacts, judgeGoals } from './edited-matches.ts'

// When two names count as the same (issue 2158). The names are made up.

const full = 'Kees van der Berg'

/** A goal of the opponent in the tenth minute. */
const goal = (player: string, rest: Partial<GoalFields> = {}): GoalFields => ({
  minute: 10,
  ours: false,
  ownGoal: false,
  penalty: false,
  player,
  playerId: null,
  stoppageMinutes: null,
  ...rest,
})

describe('isSameName', () => {
  it.each([
    ['Berg', full],
    ['Van der Berg', full],
    ['der berg', full],
    ['K. van der Berg', full],
    ['K. J. de Vries', 'Kees Jan de Vries'],
    ['K.J. de Vries', 'Kees Jan de Vries'],
    ['Jan de Vries', 'Kees Jan de Vries'],
    ['J. de Vries', 'Jan de Vries'],
    ['J. de Vries', 'Kees Jan de Vries'],
    ["'t Hof", 'Jan ’t Hof'],
    ['J. in het Veld', 'Jan in het Veld'],
    ['K. de Vries', 'Kees Jan de Vries'],
    ['Duran', 'Zoë Dúran'],
    ['Z. Dúran', 'Zoe Duran'],
    ['Sorensen', 'Mads Sørensen'],
    [full, full],
  ])('counts %s and %s as the same, either way round', (short, long) => {
    expect(isSameName(short, long)).toBe(true)
    expect(isSameName(long, short)).toBe(true)
  })

  it.each([
    ['Piet van der Berg', full],
    ['P. van der Berg', full],
    ['Kees', full],
    ['Kees van der', full],
    ['erg', full],
    ['K. Vries', 'Kees de Vries'],
    ['D. Jong', 'Piet de Jong'],
    ['T. Hof', "Jan 't Hof"],
    ['T. Hof', 'Jan ’t Hof'],
    ['H. Veld', 'Jan in het Veld'],
    ['K. Berg', full],
    ['P. de Vries', 'Kees Jan de Vries'],
    ['Kees de Vries', 'Kees Jan de Vries'],
    ['K.', full],
    ['', full],
  ])('keeps %s and %s apart, either way round', (one, other) => {
    expect(isSameName(one, other)).toBe(false)
    expect(isSameName(other, one)).toBe(false)
  })
})

describe('judgeGoals', () => {
  it('calls the same names in any case the same', () => {
    expect(judgeGoals([goal(full)], [goal('KEES VAN DER BERG')])).toBe('same')
  })

  it('has nothing to say about a shorter or fuller name, so the entry stays', () => {
    expect(judgeGoals([goal(full)], [goal('Berg')])).toBe('nothing')
    expect(judgeGoals([goal('Berg')], [goal(full)])).toBe('nothing')
    expect(judgeGoals([goal('Zoë Dúran')], [goal('Zoe Duran')])).toBe('nothing')
    expect(judgeGoals([goal(full, { ownGoal: true })], [goal('Berg', { ownGoal: true })])).toBe('nothing')
  })

  it('gives each of two goals in the same minute its own goal', () => {
    // "Berg" fits both, so it has to go to Piet once "K." can only be Kees.
    const entry = [goal(full), goal('Piet van der Berg')]

    expect(judgeGoals(entry, [goal('Berg'), goal('K. van der Berg')])).toBe('nothing')
    expect(judgeGoals(entry, [goal('Berg'), goal('Berg')])).toBe('nothing')
    expect(judgeGoals(entry, [goal('K. van der Berg'), goal('K. van der Berg')])).toBe('different')
  })

  it.each([
    ['another name', goal('Vries')],
    ['another minute', goal('Berg', { minute: 11 })],
    ['another stoppage time', goal('Berg', { stoppageMinutes: 1 })],
    ['the other side', goal('Berg', { ours: true })],
    ['an own goal', goal('Berg', { ownGoal: true })],
    ['a penalty', goal('Berg', { penalty: true })],
  ])('reports %s', (_name, other) => {
    expect(judgeGoals([goal(full)], [other])).toBe('different')
  })

  it('reports a goal that is missing or extra next to a shorter name', () => {
    const entry = [goal(full), goal('Jan de Vries', { minute: 20 })]

    expect(judgeGoals(entry, [goal('Berg')])).toBe('different')
    expect(judgeGoals([goal(full)], [goal('Berg'), goal('Vries', { minute: 20 })])).toBe('different')
  })

  it('compares two players of ours on the player alone, and names when only one is a player', () => {
    const ours = (player: string, playerId: null | number) => goal(player, { ours: true, playerId })

    expect(judgeGoals([ours(full, 1)], [ours('Vries', 1)])).toBe('same')
    expect(judgeGoals([ours(full, 1)], [ours('Berg', 2)])).toBe('different')
    expect(judgeGoals([ours(full, 1)], [ours('Berg', null)])).toBe('nothing')
    expect(judgeGoals([ours(full, null)], [ours(full, 1)])).toBe('nothing')
    expect(judgeGoals([ours(full, 1)], [ours('Vries', null)])).toBe('different')
  })
})

describe('judgeFacts', () => {
  const facts = (rest: Partial<FactsFields> = {}): FactsFields => ({
    attendance: 20_000,
    note: null,
    referee: full,
    stadium: 'Abe Lenstra Stadion',
    stadiumId: null,
    ...rest,
  })

  it('has nothing to say about a shorter or fuller name of the referee', () => {
    expect(judgeFacts(facts(), facts({ referee: 'Van der Berg' }))).toBe('nothing')
    expect(judgeFacts(facts({ referee: 'K. van der Berg' }), facts())).toBe('nothing')
  })

  it('is not caught up with Wikipedia while the mark neutral ground differs, and is no difference either (#1855)', () => {
    expect(judgeFacts(facts({ neutral: true }), facts({ neutral: false }))).toBe('nothing')
    expect(judgeFacts(facts({ neutral: false }), facts({ neutral: true }))).toBe('nothing')
    expect(judgeFacts(facts({ neutral: true }), facts({ neutral: true }))).toBe('same')
    expect(judgeFacts(facts(), facts({ neutral: false }))).toBe('same')
  })

  it.each([
    ['another referee', facts({ referee: 'Piet van der Berg' })],
    ['other spectators next to a shorter name', facts({ attendance: 21_000, referee: 'Berg' })],
  ])('reports %s', (_name, wikipedia) => {
    expect(judgeFacts(facts(), wikipedia)).toBe('different')
  })

  it('reports a referee that the entry lacks', () => {
    expect(judgeFacts(facts({ referee: null }), facts())).toBe('different')
  })
})
