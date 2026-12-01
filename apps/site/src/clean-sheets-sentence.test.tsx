import type { PublicMatch } from '@fansite/db/queries'

import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import type { CompetitionChoice } from './competition'

import { CleanSheetsCard } from './MatchViews'
import { matchData } from './test-matches'

// Made-up matches in which we kept a clean sheet, as the card of all seasons counts them.

const [first] = matchData.matches

const sheet = (round: number, goalsFor: number, competition: PublicMatch['competition'] = 'Eredivisie') => ({
  ...first!,
  competition,
  goals: [],
  goalsAgainst: 0,
  goalsFor,
  round: `Speelronde ${round}`,
  status: 'played' as const,
})

/** The paragraph of the card of all seasons. */
const sentences = (matches: PublicMatch[], competition: CompetitionChoice = 'all') =>
  /<p>([^<]*de nul gehouden[^<]*)<\/p>/u.exec(
    renderToStaticMarkup(
      <CleanSheetsCard
        competition={competition}
        matches={matches}
        now={new Date('2026-11-30T12:00:00Z')}
        since="1990/91"
      />,
    ),
  )?.[1]

describe('the sentences of De nul gehouden over all seasons', () => {
  it('say that none ended 0–0', () => {
    expect(sentences([sheet(1, 1), sheet(2, 3)])).toBe(
      '2 keer de nul gehouden in 2 wedstrijden. Geen daarvan eindigde in 0–0.',
    )
  })

  it('say in the singular that one did', () => {
    expect(sentences([sheet(1, 0)])).toBe('1 keer de nul gehouden in 1 wedstrijd. 1 daarvan eindigde in 0–0.')
  })

  it('count those that ended 0–0, and only those', () => {
    expect(sentences([sheet(1, 0), sheet(2, 0), sheet(3, 2), sheet(4, 1), sheet(5, 4)])).toBe(
      '5 keer de nul gehouden in 5 wedstrijden. 2 daarvan eindigden in 0–0.',
    )
  })

  it('keep "Nog niet" without a clean sheet, as the current season counts too', () => {
    expect(sentences([{ ...sheet(1, 2), goalsAgainst: 1 }])).toBe('Nog niet de nul gehouden sinds 1990/91.')
  })

  it('follow the choice of competition', () => {
    const matches = [sheet(1, 0), sheet(2, 1), sheet(3, 0, 'KNVB Beker'), sheet(4, 0, 'KNVB Beker')]

    expect(sentences(matches, 'league')).toBe('2 keer de nul gehouden in 2 wedstrijden. 1 daarvan eindigde in 0–0.')
    expect(sentences(matches, 'cup')).toBe('2 keer de nul gehouden in 2 wedstrijden. 2 daarvan eindigden in 0–0.')
  })
})
