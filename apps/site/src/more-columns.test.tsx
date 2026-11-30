// @vitest-environment jsdom
import type { PublicMatch } from '@fansite/db/queries'

import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import type { PlayerSeason } from './player-seasons'

import { CoachResultsCard } from './CoachResultsCard'
import { CompetitionTallyCard } from './CompetitionTallyCard'
import { CountryTallyCard } from './CountryTallyCard'
import { MatchFlowCard } from './MatchViews'
import { ClubSummaryCard } from './OpponentViews'
import { PlayerSeasonsCard } from './PlayerSeasonsCard'
import { RefereesCard } from './RefereesCard'

// The tables with matches played, won, drawn and lost and one more column of figures show won,
// drawn and lost after the button Toon meer where they have little room (#1761). Every club,
// coach, referee and match is made up.

afterEach(cleanup)

const figures = { drawn: 1, lost: 1, played: 3, won: 1 }

const goal = { minute: 12, ours: true, ownGoal: false, penalty: false, stoppageMinutes: null }

const match = {
  competition: 'Eredivisie',
  goals: [goal],
  goalsAgainst: 0,
  goalsFor: 1,
  home: true,
  id: 1,
  matchDate: '2001-01-01',
  opponent: 'Testdorp FC',
  status: 'played',
} as unknown as PublicMatch

const cards = [
  [
    'Per competitie',
    <CompetitionTallyCard
      key="competition"
      tallies={[{ ...figures, goalsAgainst: 1, goalsFor: 2, label: 'Eredivisie', value: 'eredivisie' }]}
    />,
  ],
  [
    'Europa per land',
    <CountryTallyCard key="country" tallies={[{ ...figures, country: 'DE', goalsAgainst: 1, goalsFor: 2 }]} />,
  ],
  [
    'Resultaten per hoofdtrainer',
    <CoachResultsCard
      choice="all"
      competitions={['Eredivisie']}
      key="coach"
      results={[
        {
          ...figures,
          from: '2001-07-01',
          interim: false,
          name: 'Trainer Proef',
          period: '2001 – 2002',
          pointsPerMatch: '1,33',
        },
      ]}
      since="2001/02"
    />,
  ],
  [
    'Scheidsrechters',
    <RefereesCard key="referees" known={3} played={3} referees={1} rows={[{ ...figures, name: 'Fluiter Proef' }]} />,
  ],
  ['Hoe de wedstrijden verlopen', <MatchFlowCard key="flow" matches={[match]} />],
  [
    'Onze uitslagen tegen Testdorp FC',
    <ClubSummaryCard
      choice="all"
      competitions={['Eredivisie']}
      key="club"
      name="Testdorp FC"
      now={new Date('2026-11-30T12:00:00Z')}
      since="2001/02"
      summary={{
        away: { ...figures, goalsAgainst: 1, goalsFor: 2 },
        biggestLoss: undefined,
        biggestWin: undefined,
        home: { ...figures, goalsAgainst: 1, goalsFor: 2 },
        total: { drawn: 2, goalsAgainst: 2, goalsFor: 4, lost: 2, played: 6, won: 2 },
      }}
    />,
  ],
] as const

describe.each(cards)('the columns behind Toon meer of %s', (name, card) => {
  it('are won, drawn and lost, with their words in the legend', () => {
    const { container } = render(card)

    for (const table of container.querySelectorAll('table')) {
      const headers = [...table.querySelectorAll('thead th.hf-more-column')]

      expect(headers.map((header) => header.textContent?.trim())).toEqual(['winst', 'gelijk', 'verlies'])
    }

    expect(container.querySelectorAll('.hf-table-legend-item.hf-more-column')).toHaveLength(3)
  })

  it('show after one button, named after the card, which says whether they are shown', () => {
    const { container } = render(card)
    const button = screen.getByRole('button', { name: `Toon meer, kolommen van ${name}` })

    expect(button.getAttribute('aria-expanded')).toBe('false')
    fireEvent.click(button)
    expect(button.getAttribute('aria-expanded')).toBe('true')
    expect(button.textContent).toContain('Toon minder')
    expect(container.querySelector('.hf-data-table-more')?.hasAttribute('data-open')).toBe(true)
  })
})

describe('the button of the card Per seizoen', () => {
  it('names its table, as every button Toon meer does', () => {
    const season = {
      assists: 1,
      goalMoments: [],
      goals: 4,
      goalsByCompetition: {},
      lineupMatches: [],
      matchesInSeason: 34,
      minutes: 2500,
      played: 30,
      red: 1,
      season: '2004/05',
      source: 'lineups',
      started: 28,
      yellow: 3,
    } as unknown as PlayerSeason

    render(
      <PlayerSeasonsCard
        address={(name) => `/spelers/${name}`}
        competitions={['Eredivisie']}
        goalkeeper={false}
        name="Proef Speler"
        seasons={[season]}
      />,
    )

    expect(screen.getByRole('button', { name: 'Toon meer, kolommen van Per seizoen' })).toBeTruthy()
  })
})
