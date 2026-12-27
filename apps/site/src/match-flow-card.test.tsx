// @vitest-environment jsdom
import type { PublicMatch } from '@fansite/db/queries'

import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import { MatchFlowCard } from './MatchViews'
import { matchData } from './test-matches'

// Made-up matches: each a 1–0, with or without the minute of the goal.

const [first] = matchData.matches
const goal = { ...matchData.matches.flatMap((match) => match.goals)[0]!, ours: true, stoppageMinutes: null }

const match = (round: number, minute: null | number): PublicMatch => ({
  ...first!,
  competition: 'Eredivisie',
  goals: [{ ...goal, minute }],
  goalsAgainst: 0,
  goalsFor: 1,
  matchDate: new Date(Date.UTC(2007, 7, round)).toISOString().slice(0, 10),
  round: `Speelronde ${round}`,
  status: 'played',
})

/** `played` matches, of which we know the minutes of the first `known`. */
const matchesWith = (known: number, played: number) =>
  Array.from({ length: played }, (_, index) => match(index + 1, index < known ? 20 : null))

afterEach(cleanup)

describe.each([
  ['a season', { season: '2007/08' }],
  ['all seasons', { since: '1990/91' }],
])('Hoe de wedstrijden verlopen over %s', (_, scope) => {
  const card = (known: number, played: number) =>
    render(<MatchFlowCard competition="league" matches={matchesWith(known, played)} surface="soft" {...scope} />)

  it('is one sentence and the line of the competition under half of the matches', () => {
    const { container } = card(2, 5)

    expect([...container.querySelectorAll('p')].map((line) => line.textContent)).toEqual([
      'Van maar 2 van de 5 wedstrijden kennen we de minuten van de doelpunten.',
      'Telt de gespeelde wedstrijden met een uitslag in de Eredivisie.',
    ])
    expect(screen.queryByRole('table')).toBeNull()
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('has its tables with exactly half of the matches', () => {
    const { container } = card(2, 4)

    expect(screen.getAllByRole('table')).toHaveLength(2)
    expect(container.textContent).not.toContain('Van maar')
    expect(container.textContent).toContain('Van 2 van de 4 wedstrijden kennen we de minuten van de doelpunten niet.')
  })
})

describe('Hoe de wedstrijden verlopen without one known match', () => {
  it('keeps the sentence about goals with a minute', () => {
    const { container } = render(<MatchFlowCard matches={matchesWith(0, 3)} season="2007/08" surface="soft" />)

    expect(container.textContent).toContain('Van 2007/08 kennen we geen doelpunten met een minuut.')
    expect(container.textContent).not.toContain('Van maar')
  })
})
