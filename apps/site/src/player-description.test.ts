import type { Person } from '@fansite/db/schema'

import { describe, expect, it } from 'vitest'

import type { PlayerPage } from './player-page'

import { descriptionLength, playerDescription } from './player-description'
import { fixedFactsSchema, playerFixedFacts, type PlayerFixedFacts } from './player-fixed-facts'
import { playerPageOf } from './player-page'

const player: Parameters<typeof playerDescription>[0] = {
  birthPlace: 'Sneek',
  bornLongAgo: false,
  country: 'NL',
  line: 'aanvaller',
  name: 'Piet Test',
  seasons: ['1990/91', '1991/92', '1992/93'],
}

const describing = (page: Partial<PlayerPage> = {}, goals?: number) => playerDescription({ ...player, ...page }, goals)

const opening = 'Piet Test, Nederlandse aanvaller uit Sneek.'
const seasons = 'Drie seizoenen bij sc Heerenveen, van 1990 tot 1993.'

describe('playerDescription', () => {
  it('types a player in the order of the example of the issue', () => {
    expect(describing()).toBe(`${opening} ${seasons}`)
  })

  it('adds his goals when we have them, and then his internationals', () => {
    const fixedFacts: PlayerFixedFacts = { internationals: [{ caps: 3, source: 'archive', team: 'Verzinland' }] }

    expect(describing({ fixedFacts }, 12)).toBe(`${opening} ${seasons} Hij maakte er twaalf doelpunten.`)
    expect(describing({ fixedFacts, seasons: ['1990/91'] })).toBe(
      `${opening} Eén seizoen bij sc Heerenveen, in 1990/91. Hij speelde drie interlands voor Verzinland.`,
    )
  })

  it('names every national team he played for', () => {
    const fixedFacts: PlayerFixedFacts = {
      internationals: [
        { caps: 2, source: 'archive', team: 'Verzinland' },
        { source: 'archive', team: 'Fantasia' },
      ],
    }

    expect(describing({ birthPlace: undefined, fixedFacts, line: undefined, seasons: [] })).toBe(
      'Piet Test, Nederlandse voetballer. Hij speelde twee interlands voor Verzinland. Hij speelde interlands voor Fantasia.',
    )
  })

  it('names the clubs before and after ours when he has no internationals', () => {
    const fixedFacts: PlayerFixedFacts = {
      clubs: [
        { club: 'SV Later', source: 'archive', when: 'after', year: 1993 },
        { club: 'SV Eerder', source: 'archive', when: 'before', year: 1990 },
      ],
    }

    expect(describing({ fixedFacts, seasons: ['1990/91'] })).toBe(
      `${opening} Eén seizoen bij sc Heerenveen, in 1990/91. Eerder speelde hij bij SV Eerder.`.concat(
        ' Later speelde hij bij SV Later.',
      ),
    )
  })

  it.each([
    ['no goals', 0],
    ['goals we may miss', undefined],
  ])('leaves out the goals: %s', (_name, goals) => {
    expect(describing({}, goals)).toBe(`${opening} ${seasons}`)
  })

  it('leaves out the goals of a goalkeeper', () => {
    expect(describing({ line: 'doelman' }, 2)).toBe(`Piet Test, Nederlandse doelman uit Sneek. ${seasons}`)
  })

  it('names both spells', () => {
    expect(describing({ seasons: ['1990/91', '1991/92', '1995/96'] })).toBe(
      `${opening} Drie seizoenen bij sc Heerenveen, van 1990 tot 1992 en in 1995/96.`,
    )
  })

  it.each([
    [['2025/26', '2026/27'], 'Twee seizoenen bij sc Heerenveen, sinds 2025.'],
    [['2026/27'], 'Eén seizoen bij sc Heerenveen, sinds 2026.'],
  ])('gives a player of the squad of now no last year: %s', (played, sentence) => {
    expect(describing({ inSquadNow: true, seasons: played })).toBe(`${opening} ${sentence}`)
  })

  it('leaves out what we do not know', () => {
    const unknown = { birthPlace: undefined, country: undefined, line: undefined }

    expect(describing(unknown)).toBe('Piet Test speelde drie seizoenen bij sc Heerenveen, van 1990 tot 1993.')
    expect(describing({ ...unknown, seasons: [] })).toBe('Piet Test.')
    expect(describing({ birthPlace: undefined, line: undefined })).toBe(`Piet Test, Nederlandse voetballer. ${seasons}`)
    expect(describing({ country: undefined })).toBe(`Piet Test, aanvaller uit Sneek. ${seasons}`)
  })

  it('names no birthplace that the page does not show', () => {
    expect(describing({ bornLongAgo: true })).toBe(`Piet Test, Nederlandse aanvaller. ${seasons}`)
  })

  it('drops parts from the end for a long name, and keeps whole sentences', () => {
    const name = 'Jan-Willem van der Heijden tot Oosterveld van de Lange Achternaam'
    const fixedFacts: PlayerFixedFacts = { internationals: [{ source: 'archive', team: 'Verzinland' }] }
    const long = describing({ fixedFacts, name }, 12)

    expect(long).toBe(`${name}, Nederlandse aanvaller uit Sneek. ${seasons}`)
    expect(long.length).toBeLessThanOrEqual(descriptionLength)

    const longer = `${name} ${'x'.repeat(30)}`

    expect(describing({ name: longer })).toBe(`${longer}, Nederlandse aanvaller uit Sneek.`)
    expect(describing({ name: `${name} ${'x'.repeat(62)}` })).toBe(`${name} ${'x'.repeat(62)}, Nederlandse aanvaller.`)
    expect(describing({ name: 'x'.repeat(200) })).toBe(`${'x'.repeat(200)}.`)
  })

  it('says nothing about the site', () => {
    expect(describing({}, 1)).not.toMatch(/bron|site|pagina| we |Met de/u)
  })
})

describe('playerPageOf, for the description', () => {
  const person = {
    birthDate: null,
    birthDatePrecision: null,
    deathDate: null,
    name: 'Piet Test',
    slug: 'piet-test',
    wikidataReadAt: null,
    wikipediaPage: null,
  } as Person
  const today = new Date('2026-10-23T12:00:00Z')

  it.each([
    ['in the squad of this season', { inSquad: true, season: '2026/27' }, true],
    ['gone from the squad', { inSquad: false, season: '2026/27' }, undefined],
    ['of an earlier season', { inSquad: true, season: '2025/26' }, undefined],
  ])('says whether he is in the squad of now: %s', (_name, row, expected) => {
    expect(playerPageOf(person, [{ ...row, sourceName: 'Test' }], undefined, today).inSquadNow).toBe(expected)
  })
})

describe('player-fixed-facts.json', () => {
  it('holds only whole facts', () => {
    expect(fixedFactsSchema.safeParse(playerFixedFacts).error?.issues ?? []).toEqual([])
  })

  it.each([
    ['no fact', {}],
    ['a fact without its source', { prizes: [{ prize: 'Schoen', year: 2000 }] }],
    ['an unknown kind', { quotes: [] }],
  ])('refuses %s', (_name, value) => {
    expect(fixedFactsSchema.safeParse({ 'piet-test': value }).success).toBe(false)
  })
})
