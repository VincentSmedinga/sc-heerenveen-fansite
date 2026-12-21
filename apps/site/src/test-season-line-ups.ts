import type { LineUpMatch, SeasonLineUps } from '@fansite/db/match-reports'

// Made-up line-ups for the tests of the card "Basisspelers per positie": `count` matches in
// 4-2-3-1 with the same eleven, and in the last two of them another left winger.
export function lineUps(count: number, competition: LineUpMatch['competition'] = 'Eredivisie'): SeasonLineUps {
  const matches = Array.from({ length: count }, (_, index): LineUpMatch => ({
    competition,
    formation: '4-2-3-1',
    id: index + 1,
    placesUnknown: false,
    players: Array.from({ length: 11 }, (_, place) => {
      const playerId = place === 7 && index >= count - 2 ? 12 : place + 1

      return { id: index * 100 + place, name: `Voor Speler${playerId}`, playerId }
    }),
    reported: true,
    source: null,
  }))

  return { matches, names: new Map() }
}
