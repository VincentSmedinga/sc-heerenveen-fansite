import type { PublicMatch } from '@fansite/db/queries'

import type { AllMatch } from './matches'

import { matchData } from './test-matches'

/*
 * Made-up matches of the season 2025/26, for the tests of the theme page Resultaten: a home win
 * and an away draw in the Eredivisie and an away defeat in the cup. So all matches together are
 * 1–1–1 with 5–7 goals, the Eredivisie 1–1–0 with 5–3 and the cup 0–0–1 with 0–4.
 */

const earlier = (match: Partial<PublicMatch>): AllMatch => ({
  ...(matchData.matches[0] as PublicMatch),
  clubName: null,
  clubSlug: null,
  opponentCountry: null,
  season: '2025/26',
  ...match,
})

export const earlierResults: AllMatch[] = [
  earlier({ matchDate: '2025-09-20', opponent: 'Vorig Seizoen FC' }),
  earlier({ goalsAgainst: 2, goalsFor: 2, home: false, matchDate: '2025-10-04', opponent: 'Testdorp FC' }),
  earlier({
    competition: 'KNVB Beker',
    goalsAgainst: 4,
    goalsFor: 0,
    home: false,
    matchDate: '2025-10-28',
    opponent: 'Voorbeeld United',
    round: 'Tweede ronde',
  }),
]
