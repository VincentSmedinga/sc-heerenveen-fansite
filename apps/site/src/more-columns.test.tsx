// @vitest-environment jsdom
import type { PublicMatch } from '@fansite/db/queries'

import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import type { ClubSummary } from './opponents'
import type { PlayerSeason } from './player-seasons'

import { CoachResultsCard } from './CoachResultsCard'
import { CompetitionTallyCard } from './CompetitionTallyCard'
import { CountryTallyCard } from './CountryTallyCard'
import { AttendanceCard, MatchFlowCard } from './MatchViews'
import { ClubPlacesCard, ClubSummaryCard } from './OpponentViews'
import { PlayerSeasonsCard } from './PlayerSeasonsCard'
import { AllPlayersCard, GoalkeepersCard } from './RecordFiguresCards'
import { RefereesCard } from './RefereesCard'
import { SeasonsCard } from './SeasonBySeasonCard'
import { recordPlayer } from './test-record-figures'

// The tables with matches played, won, drawn and lost and one more column of figures show won,
// drawn and lost after the button Toon meer where they have little room (#1761). Every club,
// coach, referee and match is made up.

afterEach(cleanup)

const figures = { drawn: 1, lost: 1, played: 3, won: 1 }
const noMeetings = { drawn: 0, goalsAgainst: 0, goalsFor: 0, lost: 0, played: 0, won: 0 }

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
      choice="all"
      competitions={['Eredivisie']}
      key="competition"
      since="1990/91"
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
          includesTwoPointSeasons: false,
          interim: false,
          name: 'Trainer Proef',
          period: '2001 – 2002',
          pointsPerMatch: '1,33',
        },
      ]}
      since="2001/02"
      surface="soft"
    />,
  ],
  [
    'Scheidsrechters in Nederland',
    <RefereesCard
      key="referees"
      known={3}
      played={3}
      rows={[
        {
          ...figures,
          givenName: 'Fluiter',
          name: 'Fluiter Proef',
          position: 1,
          sortName: 'Proef',
          surname: 'Proef',
          years: '2001',
        },
      ]}
      surface="soft"
    />,
  ],
  [
    'Onze uitslagen tegen Testdorp FC',
    <ClubSummaryCard
      choice="all"
      competitions={['Eredivisie']}
      key="club"
      name="Testdorp FC"
      since="2001/02"
      summary={{
        away: { ...figures, goalsAgainst: 1, goalsFor: 2 },
        biggestLoss: undefined,
        biggestWin: undefined,
        home: { ...figures, goalsAgainst: 1, goalsFor: 2 },
        neutral: noMeetings,
        total: { drawn: 2, goalsAgainst: 2, goalsFor: 4, lost: 2, played: 6, won: 2 },
      }}
    />,
  ],
] as const

// A column goes behind the button where the card is narrower than its step (#2721).
const steps = ['.hf-more-column', '.hf-more-narrower', '.hf-more-narrowest']
const headersBehindButton = steps.map((step) => `thead th${step}`).join(', ')
const legendBehindButton = steps.map((step) => `.hf-table-legend-item${step}`).join(', ')

describe.each(cards)('the columns behind Toon meer of %s', (name, card) => {
  it('are won, drawn and lost, with their words in the legend', () => {
    const { container } = render(card)

    for (const table of container.querySelectorAll('table')) {
      const headers = [...table.querySelectorAll(headersBehindButton)]

      // On the narrowest phone the years of a referee wait behind the button too (#2976).
      const years = name === 'Scheidsrechters in Nederland' ? ['Jaren'] : []

      expect(headers.map((header) => header.textContent?.trim())).toEqual([...years, 'winst', 'gelijk', 'verlies'])
    }

    expect(container.querySelectorAll(legendBehindButton)).toHaveLength(3)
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

describe('the columns of the other tables that hide some (#1782)', () => {
  const hidden = (container: HTMLElement) =>
    [...container.querySelectorAll(headersBehindButton)].map((header) => header.textContent?.trim())
  const button = (name: string) => screen.getByRole('button', { name: `Toon meer, kolommen van ${name}` })

  it('are won, drawn and lost in Seizoenen in cijfers', () => {
    const { container } = render(
      <SeasonsCard
        choice="all"
        competitions={['Eredivisie']}
        current="2026/27"
        leagueTallies={new Map()}
        places={[]}
        seasons={['2026/27']}
        tallies={new Map([['2026/27', { drawn: 1, goalsAgainst: 1, goalsFor: 2, lost: 1, won: 1 }]])}
        unknownResults={new Map()}
      />,
    )

    expect(hidden(container)).toEqual(['winst', 'gelijk', 'verlies'])
    // They fit on most phones, so they go only where the card is narrower (#2721).
    expect(container.querySelectorAll('thead th.hf-more-narrower')).toHaveLength(3)
    expect(button('Seizoenen in cijfers')).toBeTruthy()
  })

  it('is the competition in the table of the crowds, only with all competitions', () => {
    const matches = [{ ...match, attendance: 20000 }]
    const { container } = render(<AttendanceCard competition="all" matches={matches} season="2001/02" />)

    expect(hidden(container)).toEqual(['Competitie'])
    expect(button('Toeschouwers')).toBeTruthy()
    cleanup()
    render(<AttendanceCard competition="league" matches={matches} season="2001/02" />)
    expect(screen.queryByRole('button', { name: /^Toon meer/u })).toBeNull()
  })

  it('are the line-ups, the substitutions and the cards in Speeltijd per speler', () => {
    const { container } = render(
      <AllPlayersCard
        competition="all"
        competitions={['Eredivisie']}
        figures={{
          goalsFor: 0,
          known: 1,
          maxMinutes: 90,
          played: 1,
          players: [recordPlayer(1, 'Een Proef', { matches: 1, minutes: 90 })],
          seasonHasRecords: true,
        }}
        season="2026/27"
      />,
    )

    // The goals and the assists go only where the card is narrower (#2976).
    expect(hidden(container)).toEqual(['basis', 'gewisseld', 'ingevallen', 'doelpunten', 'assists', 'geel', 'rood'])
    expect(button('Speeltijd per speler')).toBeTruthy()
  })

  it('keeps the minutes right after gespeeld in Doelmannen, and hides only gespeeld (#1950)', () => {
    const { container } = render(
      <GoalkeepersCard
        competition="all"
        competitions={['Eredivisie']}
        figures={{
          goalsFor: 0,
          known: 1,
          maxMinutes: 90,
          played: 1,
          players: [recordPlayer(1, 'Een Doelman', { matches: 1, minutes: 90, personLine: 'doelman' })],
          seasonHasRecords: true,
        }}
        season="2026/27"
      />,
    )

    expect([...container.querySelectorAll('thead th')].map((header) => header.textContent?.trim())).toEqual([
      'Doelman',
      'gespeeld',
      'minuten',
      'de nul',
    ])
    expect(
      [...container.querySelectorAll('thead th.hf-more-narrowest')].map((header) => header.textContent?.trim()),
    ).toEqual(['gespeeld'])
  })

  it('are none in De plek van een club en de onze, where a division is a footnote', () => {
    const { container } = render(
      <ClubPlacesCard
        current="2026/27"
        name="Testdorp FC"
        places={[{ competition: 'Eerste divisie', ours: 3, season: '2009/10', theirs: 4 }]}
        seasons={['2025/26', '2022/23', '1992/93', '1991/92']}
      />,
    )

    expect(hidden(container)).toEqual([])
    expect(container.querySelector('.hf-table-footnote')?.textContent).toBe('* Eerste divisie')
  })
})

describe('the row Neutraal of Onze uitslagen tegen … (#2966)', () => {
  const card = (neutral: ClubSummary['neutral']) => (
    <ClubSummaryCard
      choice="all"
      competitions={['Eredivisie']}
      name="Testdorp FC"
      since="2001/02"
      summary={{
        away: { ...figures, goalsAgainst: 1, goalsFor: 2 },
        biggestLoss: undefined,
        biggestWin: undefined,
        home: { ...figures, goalsAgainst: 1, goalsFor: 2 },
        neutral,
        total: { drawn: 2, goalsAgainst: 2, goalsFor: 4, lost: 2, played: 6, won: 2 },
      }}
    />
  )
  const rows = (container: HTMLElement) =>
    [...container.querySelectorAll('tbody th, tfoot th')].map((header) => header.textContent)

  it('stands between Uit and Totaal, with a caption that says so, after a match there', () => {
    const { container } = render(card({ ...noMeetings, lost: 1, played: 1 }))

    expect(rows(container)).toEqual(['Thuis', 'Uit', 'Neutraal', 'Totaal'])
    expect(container.querySelector('caption')?.textContent).toContain('thuis, uit, op neutraal terrein en in totaal')
    expect(container.textContent).not.toContain('telt bij geen van beide')
  })

  it('is not there without one', () => {
    cleanup()
    const { container } = render(card(noMeetings))

    expect(rows(container)).toEqual(['Thuis', 'Uit', 'Totaal'])
    expect(container.querySelector('caption')?.textContent).not.toContain('neutraal')
  })
})

describe('Hoe de wedstrijden verlopen', () => {
  it('shows every column, without the button Toon meer', () => {
    const { container } = render(<MatchFlowCard matches={[match]} surface="soft" />)

    expect(screen.queryByRole('button', { name: /Toon meer/ })).toBeNull()
    expect(container.querySelectorAll('.hf-more-column')).toHaveLength(0)
    for (const table of container.querySelectorAll('table')) {
      expect(table.querySelectorAll('thead th')).toHaveLength(6)
    }
  })
})
