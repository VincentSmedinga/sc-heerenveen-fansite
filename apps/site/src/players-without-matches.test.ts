import { describe, expect, it } from 'vitest'

import { playersWithoutMatches, type RosterPlayer, type SeasonRoster } from './players-without-matches'
import { recordPlayer } from './test-record-figures'

const row = (id: number, given: string, family: string, values: Partial<RosterPlayer> = {}): RosterPlayer => ({
  id,
  name: `${given} ${family}`,
  personFamilyName: family,
  personFamilyNamePrefix: null,
  personGivenName: given,
  personSlug: `${given}-${family}`.toLowerCase(),
  position: null,
  scored: false,
  source: 'selectie',
  tookPart: true,
  ...values,
})

const roster = (
  players: RosterPlayer[],
  values: Partial<NonNullable<SeasonRoster['completeness']>> = {},
): SeasonRoster => ({
  completeness: { bestSource: 'selectie', level: 'compleet', markedComplete: false, ...values },
  players,
})

// Played, on the bench and, only in the squad, in no record.
const played = recordPlayer(1, 'Anna Speler', { matches: 3, personFamilyName: 'Speler', personSlug: 'anna-speler' })
const benched = recordPlayer(2, 'Bram Bank', {
  personFamilyName: 'Bank',
  personGivenName: 'Bram',
  personSlug: 'bram-bank',
})
const squad = [row(1, 'Anna', 'Speler'), row(2, 'Bram', 'Bank'), row(3, 'Cor', 'Afwezig')]

const sentence = (values: Partial<Parameters<typeof playersWithoutMatches>[0]> = {}) =>
  playersWithoutMatches({
    competition: 'all',
    competitions: ['Eredivisie', 'KNVB-beker'],
    current: false,
    figures: { known: 10, played: 10, players: [played, benched] },
    roster: roster(squad),
    season: { players: [played, benched] },
    ...values,
  })

const names = (result: ReturnType<typeof playersWithoutMatches>) => result?.players.map((player) => player.surname)

describe('playersWithoutMatches', () => {
  it('names the player on the bench and the one in no record, on family name, with a link', () => {
    const result = sentence()

    expect(result?.start).toBe('Geen wedstrijden:')
    expect(names(result)).toEqual(['Afwezig', 'Bank'])
    expect(result?.players[1]).toMatchObject({ givenName: 'Bram', href: '/spelers/bram-bank' })
  })

  it('says "Nog geen" in the running season', () => {
    expect(sentence({ current: true })?.start).toBe('Nog geen wedstrijden:')
  })

  it('says that we do not know their matches when a line-up is missing', () => {
    const figures = { known: 8, played: 10, players: [played, benched] }

    expect(sentence({ figures })?.start).toBe('Van deze spelers kennen we geen wedstrijden:')
    expect(sentence({ current: true, figures })?.start).toBe('Van deze spelers kennen we nog geen wedstrijden:')
  })

  it('leaves out a player with a card of a match without a record (#2730)', () => {
    const result = sentence({
      figures: {
        known: 8,
        played: 10,
        players: [played, benched],
        unrecorded: { carded: new Set([2]), unattributed: { red: 0, yellow: 0 } },
      },
    })

    expect(names(result)).toEqual(['Afwezig'])
  })

  it('leaves out a player with a known goal, also without a line-up', () => {
    const result = sentence({ roster: roster([...squad.slice(0, 2), row(3, 'Cor', 'Afwezig', { scored: true })]) })

    expect(names(result)).toEqual(['Bank'])
  })

  it('counts the competition of the choice and names it', () => {
    // Bank played in the cup only: the choice of the league has no match of the player.
    const cup = { ...benched, matches: 1 }
    const result = sentence({ competition: 'league', season: { players: [played, cup] } })

    expect(result?.start).toBe('Geen wedstrijden in de Eredivisie:')
    expect(names(result)).toEqual(['Afwezig', 'Bank'])
  })

  it('leaves out the players of the records with another source when a better one has the season', () => {
    const record = row(4, 'Dirk', 'Gegevens', { source: 'wedstrijdgegevens' })

    expect(names(sentence({ roster: roster([...squad, record]) }))).toEqual(['Afwezig', 'Bank'])
  })

  it('names only the players of the records when we do not know the squad', () => {
    expect(names(sentence({ roster: roster(squad, { level: 'onbekend' }) }))).toEqual(['Bank'])
  })

  it('leaves out who did not take part in the season', () => {
    expect(names(sentence({ roster: roster([...squad, row(4, 'Dirk', 'Weg', { tookPart: false })]) }))).toEqual([
      'Afwezig',
      'Bank',
    ])
  })

  it('names only the goalkeepers on their card', () => {
    const keepers = [...squad, row(4, 'Dirk', 'Doel', { position: 'doelman' })]

    expect(names(sentence({ keepersOnly: true, roster: roster(keepers) }))).toEqual(['Doel'])
  })

  it('has no sentence without a line-up or when everybody played', () => {
    expect(sentence({ figures: { known: 0, played: 10, players: [] } })).toBeUndefined()
    expect(sentence({ roster: roster([squad[0]!]), season: { players: [played] } })).toBeUndefined()
  })
})
