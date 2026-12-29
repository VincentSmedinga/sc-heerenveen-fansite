import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import type { MultipleGoals } from './all-time-players'

import { MultipleGoalsCard, PenaltyTakersCard } from './PlayerGoalsCards'

// The cards Meerdere doelpunten and Strafschopnemers, of all seasons and of a season (#2703).
// The players and the matches are made up.

const times = (count: number, goals: number): MultipleGoals[] =>
  Array.from({ length: count }, (_, index) => ({
    goals,
    id: `player:${goals}:${index}`,
    match: {
      competition: 'Eredivisie',
      date: `2001-0${(index % 9) + 1}-12`,
      extraTime: false,
      goalsAgainst: 0,
      goalsFor: goals,
      home: true,
      neutral: false,
      opponent: 'Testclub',
      round: `Speelronde ${index}`,
      season: '2000/01',
    },
    scorer: { givenName: 'Jan', player: `Jan Proef${index}`, surname: `Proef${index}` },
    sortName: `Proef${index}`,
  }))

const text = (html: string) => html.replaceAll(/<[^>]*>/g, '')

const card = (list: MultipleGoals[], props: Partial<Parameters<typeof MultipleGoalsCard>[0]> = {}) =>
  renderToStaticMarkup(
    <MultipleGoalsCard
      competition="all"
      coverage={{ known: 10, played: 10 }}
      list={list}
      matches={[]}
      recordHrefs={new Map()}
      {...props}
    />,
  )

describe('MultipleGoalsCard', () => {
  it('is not there without a time', () => {
    expect(card([])).toBe('')
  })

  it('says for how many matches we know the goals, in all seasons and in a season', () => {
    const coverage = { known: 3, played: 10 }

    for (const allSeasons of [true, false]) {
      expect(text(card(times(2, 2), { allSeasons, coverage }))).toContain(
        'Van 7 van de 10 wedstrijden kennen we de doelpuntenmakers niet.',
      )
      expect(text(card(times(2, 2), { allSeasons }))).not.toContain('kennen we de doelpuntenmakers niet')
    }
  })

  it('has the number, the player and the match on each line, and a sentence for the group left out', () => {
    const html = card([...times(1, 4), ...times(12, 3)], { allSeasons: true })

    expect(html.match(/<li /g)).toHaveLength(1)
    expect(text(html)).toContain('12 jan 2001')
    expect(text(html)).toContain('4 doelpunten')
    expect(text(html)).toContain('Testclub')
    expect(html).toContain('>Nog 12 keer 3 doelpunten</p>')
  })

  it('says the sentence without "Nog" when no line stands above it', () => {
    expect(card(times(8, 2), { allSeasons: true })).toContain('>8 keer 2 doelpunten</p>')
  })

  it('ends all seasons with the link to the list page, with the choice', () => {
    const html = card(times(12, 2), { allSeasons: true, competition: 'cup' })

    expect(html).toContain('href="/spelers/doelpunten/meerdere-doelpunten?competitie=beker"')
    expect(text(html)).toContain('Alle 12 keer meerdere doelpunten')
    expect(text(card(times(1, 2), { allSeasons: true }))).toContain('De keer met meerdere doelpunten')
  })

  it('has every line of a season behind a button that says what it shows, and no link', () => {
    const html = card([...times(2, 3), ...times(8, 2)], { season: '2000/01' })

    expect(text(html)).toContain('Toon alle 10 keer meerdere doelpunten in 2000/01')
    expect(html.match(/<li /g)).toHaveLength(10)
    expect(html).toContain('>Nog 8 keer 2 doelpunten</p>')
    expect(html).not.toContain('href="/spelers/doelpunten/meerdere-doelpunten')
  })
})

describe('PenaltyTakersCard', () => {
  const goals = {
    allGoals: 9,
    goals: 9,
    known: 3,
    ownGoalsAgainst: 0,
    ownGoalsFor: 0,
    penalties: 1,
    played: 4,
    scorers: 2,
  }
  const places = (count: number) =>
    Array.from({ length: count }, (_, index) => ({
      id: `player:${index}`,
      position: 1,
      scorer: { givenName: 'Jan', player: `Jan Proef${index}`, surname: `Proef${index}` },
      times: 1,
    }))

  const takers = (count: number, props: Partial<Parameters<typeof PenaltyTakersCard>[0]> = {}) =>
    renderToStaticMarkup(
      <PenaltyTakersCard
        competition="all"
        competitions={[]}
        goals={goals}
        matches={[]}
        places={places(count)}
        season="2000/01"
        {...props}
      />,
    )

  it('has the share and the line of data, and is not there without a goal', () => {
    const html = takers(0)

    expect(html).toContain('>1 van de 9 doelpunten was een strafschop (11%)</p>')
    expect(html).toContain('kennen we de doelpuntenmakers niet')
    expect(takers(1, { goals: { ...goals, goals: 0 } })).toBe('')
  })

  it('links all seasons to the list page only with more than five players (#2646)', () => {
    const html = takers(6, { allSeasons: true })

    expect(html).toContain('href="/spelers/doelpunten/strafschoppen"')
    expect(text(html)).toContain('Alle 6 spelers met een benutte strafschop')
    expect(takers(5, { allSeasons: true })).not.toContain('/doelpunten/strafschoppen')
  })

  it('has every player of a season behind a button (#2653)', () => {
    const html = takers(6)

    expect(text(html)).toContain('Toon alle 6 spelers met een benutte strafschop')
    expect(html).not.toContain('/doelpunten/strafschoppen')
  })
})
