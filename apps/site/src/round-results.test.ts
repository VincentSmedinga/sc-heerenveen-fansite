import type { PublicLeagueResult } from '@fansite/db/queries'

import { describe, expect, it } from 'vitest'

import { roundResultsOf } from './round-results'

const result = (
  round: number,
  playedOn: string,
  homeClub: string,
  awayClub: string,
  homeGoals = 1,
  awayGoals = 0,
): PublicLeagueResult => ({ awayClub, awayGoals, homeClub, homeGoals, playedOn, round })

const match = { competition: 'Eredivisie', round: 'Speelronde 13' } as const

/** A table of 18 clubs: nine matches a round. */
const standings = Array.from({ length: 18 }, (_, index) => ({ club: `Club ${index + 1}` }))

const results = [
  result(12, '2026-11-21', 'Testdorp FC', 'Proef Boys'),
  result(13, '2026-11-29', 'Voorbeeld United', 'Oefenstad', 2, 2),
  result(13, '2026-11-28', 'sc Heerenveen', 'Testclub', 3, 1),
  result(13, '2026-11-29', 'FC Proefveld', 'Testwijk'),
  result(13, '2026-11-28', 'Oefenboys', 'SV Testveen'),
  result(14, '2026-12-05', 'Proefstad', 'Teststad'),
]

describe('roundResultsOf', () => {
  it('takes the results of the round of the match, without ours', () => {
    const round = roundResultsOf(match, results, standings, false)

    expect(round?.round).toBe(13)
    expect(round?.matches.map(({ homeClub }) => homeClub)).toEqual(['Oefenboys', 'FC Proefveld', 'Voorbeeld United'])
    expect(round?.matches.some((one) => [one.awayClub, one.homeClub].includes('sc Heerenveen'))).toBe(false)
  })

  it('leaves out ours when sc Heerenveen plays away too', () => {
    const away = [...results, result(13, '2026-11-28', 'Proefkamp', 'sc Heerenveen')]

    expect(roundResultsOf(match, away, standings, false)?.matches).toHaveLength(3)
  })

  it('orders by day, then by the home club from A to Z on one day', () => {
    const round = roundResultsOf(match, results, standings, false)

    expect(round?.matches.map(({ homeClub, playedOn }) => `${playedOn} ${homeClub}`)).toEqual([
      '2026-11-28 Oefenboys',
      '2026-11-29 FC Proefveld',
      '2026-11-29 Voorbeeld United',
    ])
  })

  it('counts the matches still to come in the current season, from the clubs of the table', () => {
    expect(roundResultsOf(match, results, standings, true)?.note).toBe('Nog 5 wedstrijden te spelen.')
    expect(roundResultsOf(match, results, standings.slice(0, 10), true)?.note).toBe('Nog 1 wedstrijd te spelen.')
  })

  it('says nothing of what is to come when the round is finished, the season is over or there is no table', () => {
    expect(roundResultsOf(match, results, standings.slice(0, 8), true)?.note).toBeUndefined()
    expect(roundResultsOf(match, results, standings, false)?.note).toBeUndefined()
    expect(roundResultsOf(match, results, [], true)?.note).toBeUndefined()
  })

  it('has no card for a round without another played match', () => {
    expect(roundResultsOf({ ...match, round: 'Speelronde 15' }, results, standings, true)).toBeUndefined()
    expect(
      roundResultsOf(match, [result(13, '2026-11-28', 'sc Heerenveen', 'Testclub')], standings, true),
    ).toBeUndefined()
  })

  it('has no card in a season without results of other clubs', () => {
    expect(roundResultsOf(match, [], standings, false)).toBeUndefined()
  })

  it('has no card for a match of the cup, of Europe or of the play-offs', () => {
    expect(
      roundResultsOf({ competition: 'KNVB Beker', round: 'Eerste ronde' }, results, standings, true),
    ).toBeUndefined()
    expect(
      roundResultsOf({ competition: 'Europa League', round: 'Speelronde 13' }, results, standings, true),
    ).toBeUndefined()
    expect(
      roundResultsOf({ competition: 'Play-offs Europa League', round: 'Halve finale' }, results, standings, true),
    ).toBeUndefined()
  })
})
