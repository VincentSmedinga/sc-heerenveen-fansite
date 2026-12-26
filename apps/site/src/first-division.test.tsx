import type { PublicMatch } from '@fansite/db/queries'

import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { leagueOf, matchFlowOf } from './matches'
import { GoalsPerQuarterCard, MatchFlowCard, SeasonCard } from './MatchViews'
import { matchData } from './test-matches'

// A made-up season in the Eerste divisie, as 1991/92 and 1992/93 were.

const [first] = matchData.matches
const goal = { ...matchData.matches.flatMap((match) => match.goals)[0]!, minute: 20, ours: true, stoppageMinutes: null }

const match = (round: number, values: Partial<PublicMatch> = {}): PublicMatch => ({
  ...first!,
  competition: 'Eerste divisie',
  goals: [goal],
  goalsAgainst: 0,
  goalsFor: 1,
  matchDate: new Date(Date.UTC(1992, 7, round)).toISOString().slice(0, 10),
  round: `Speelronde ${round}`,
  status: 'played',
  ...values,
})
const season = (count: number, values: Partial<PublicMatch> = {}) =>
  Array.from({ length: count }, (_, index) => match(index + 1, values))
const slots = (html: string) => html.match(/class="hf-bar-chart-slot"/g)?.length

describe('leagueOf', () => {
  it('is the Eerste divisie for a season with a match of it, and otherwise the Eredivisie', () => {
    expect(leagueOf([match(1), match(2, { competition: 'KNVB Beker' })])).toBe('Eerste divisie')
    expect(leagueOf([match(1, { competition: 'Eredivisie' })])).toBe('Eredivisie')
    expect(leagueOf([])).toBe('Eredivisie')
  })
})

describe('the cards of a season in the Eerste divisie', () => {
  it('counts the league matches in the flow of the matches, and not the cup or the play-offs', () => {
    const matches = [
      ...season(2),
      match(3, { competition: 'KNVB Beker' }),
      match(4, { competition: 'Play-offs UEFA Cup' }),
    ]

    expect(matchFlowOf(matches, 3, 'league')).toMatchObject({ known: 2, played: 2 })
  })

  it('names the Eerste divisie on the card Verloop van het seizoen in its last line, without a label above it', () => {
    const html = renderToStaticMarkup(<SeasonCard matches={season(2)} season="1992/93" surface="default" />)

    expect(html).not.toContain('>Eerste divisie</span>')
    expect(html).toMatch(/<p class="hf-meta">Alleen de Eerste divisie<\/p><\/section>$/)
    expect(html).not.toContain('Eredivisie')
  })

  it('names the Eerste divisie among the matches Hoe de wedstrijden verlopen counts', () => {
    const html = renderToStaticMarkup(
      <MatchFlowCard competition="league" matches={season(2)} season="1992/93" surface="default" />,
    )

    expect(html).toContain('Telt de gespeelde wedstrijden met een uitslag in de Eerste divisie.')
    expect(html).not.toContain('Eredivisie')
  })

  it('shows the tables of Hoe de wedstrijden verlopen', () => {
    const html = renderToStaticMarkup(<MatchFlowCard matches={season(2)} season="1992/93" surface="soft" />)

    expect(html).toContain('Wat er gebeurt na het eerste doelpunt')
    expect(html).toContain('In 1992/93 wonnen we na een achterstand geen wedstrijd.')
    expect(html).not.toContain('nog')
  })
})

describe('the places of the chart of a season', () => {
  it('are 34 with fewer matches', () => {
    expect(slots(renderToStaticMarkup(<SeasonCard matches={season(3)} surface="warm" />))).toBe(34)
  })

  it('are one for each league match when there are more, also one still to be played', () => {
    const matches = [
      ...season(36),
      match(37, { goalsAgainst: null, goalsFor: null, status: 'scheduled' }),
      match(38, { goalsAgainst: null, goalsFor: null, status: 'postponed' }),
      // Neither a cancelled match nor a cup tie has a place.
      match(39, { goalsAgainst: null, goalsFor: null, status: 'cancelled' }),
      match(40, { competition: 'KNVB Beker' }),
    ]

    expect(slots(renderToStaticMarkup(<SeasonCard matches={matches} surface="warm" />))).toBe(38)
  })
})

describe('a season without a goal with a minute', () => {
  const matches = season(2, { goals: [] })
  const over = 'Van 1992/93 kennen we geen doelpunten met een minuut.'
  const current = 'We hebben nog geen doelpunten met een minuut van dit seizoen. Kijk straks nog eens.'

  it('says so on both cards when the season is over, without asking to look again', () => {
    for (const html of [
      renderToStaticMarkup(<MatchFlowCard matches={matches} season="1992/93" surface="soft" />),
      renderToStaticMarkup(<GoalsPerQuarterCard competition="all" matches={matches} season="1992/93" />),
    ]) {
      expect(html).toContain(over)
      expect(html).not.toContain('Kijk straks')
      expect(html).not.toContain('dit seizoen')
    }
  })

  it('says of how many matches we miss a minute when each has a goal with one and a goal without', () => {
    const partly = season(2, { goals: [goal, { ...goal, minute: null }], goalsFor: 2 })

    for (const html of [
      renderToStaticMarkup(<MatchFlowCard matches={partly} season="1992/93" surface="soft" />),
      renderToStaticMarkup(<GoalsPerQuarterCard competition="all" matches={partly} season="1992/93" />),
      renderToStaticMarkup(<GoalsPerQuarterCard competition="all" matches={partly} />),
    ]) {
      expect(html).toContain('Van 2 van de 2 wedstrijden kennen we de minuten van de doelpunten niet.')
      expect(html).not.toContain('geen doelpunten met een minuut')
    }
  })

  it('asks to look again on both cards in the current season', () => {
    for (const html of [
      renderToStaticMarkup(<MatchFlowCard matches={matches} surface="soft" />),
      renderToStaticMarkup(<GoalsPerQuarterCard competition="all" matches={matches} />),
    ]) {
      expect(html).toContain(current)
      expect(html).not.toContain(over)
    }
  })
})
