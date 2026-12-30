import type { PlayerPosition } from '@fansite/db/schema'

import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import type { GoalGroups } from './goal-groups'

import { GoalsPerCountryCard, GoalsPerLineCard } from './GoalGroupsCards'
import { withoutIcons } from './without-icons'

const render = (element: React.ReactElement) => withoutIcons(renderToStaticMarkup(element))

const lineGroups: GoalGroups = {
  counted: 9,
  groups: [
    { goals: 7, key: 'aanvaller', name: 'Aanvallers' },
    { goals: 2, key: 'verdediger', name: 'Verdedigers' },
  ],
  total: 9,
}

const groupsOf = (...counts: [PlayerPosition, string, number][]): GoalGroups => {
  const groups = counts.map(([key, name, goals]) => ({ goals, key, name }))
  const counted = groups.reduce((sum, group) => sum + group.goals, 0)

  return { counted, groups, total: counted }
}

const renderLines = (groups: GoalGroups, props: { over?: string; season?: string } = { season: '2026/27' }) =>
  render(<GoalsPerLineCard competition="all" competitions={['Eredivisie']} groups={groups} {...props} />)

describe('GoalsPerLineCard', () => {
  it('has one bar in parts with a legend, both hidden, and the counts in a sentence', () => {
    const html = renderLines(lineGroups)

    expect(html).toContain('id="per-linie"')
    expect(html).toContain('Per linie')
    expect(html).toContain('<div aria-hidden="true" class="hf-split-bar hf-split-bar-numbers">')
    expect(html).toContain('<div aria-hidden="true" class="hf-split-bar-legend">')
    expect(html).toContain('hf-split-bar-tone-whole')
    expect(html).toContain('hf-split-bar-tone-came-on')
    expect(html).toContain('<p class="hf-visually-hidden">7 doelpunten van aanvallers en 2 van verdedigers.</p>')
    expect(html).toContain('De linie van de doelpuntenmaker. Eigen doelpunten tellen niet mee.')
    expect(html).not.toContain('sinds')
  })

  it('adds a grey part for the goals of a goalkeeper, after the other lines', () => {
    const html = renderLines(
      groupsOf(
        ['aanvaller', 'Aanvallers', 2],
        ['middenvelder', 'Middenvelders', 1],
        ['verdediger', 'Verdedigers', 1],
        ['doelman', 'Doelmannen', 1],
      ),
    )

    expect(html).toContain('hf-split-bar-tone-substituted')
    expect(html).toContain('hf-split-bar-tone-theirs')
    expect(html).toContain('Doelmannen')
    expect(html).toContain(
      '2 doelpunten van aanvallers, 1 van een middenvelder, 1 van een verdediger en 1 van een doelman.',
    )
  })

  it('shows the bar from four goals, also when one line scored them all', () => {
    const html = renderLines(groupsOf(['aanvaller', 'Aanvallers', 4]))

    expect(html).toContain('hf-split-bar-numbers')
    expect(html).toContain('4 doelpunten van aanvallers.')
  })

  it('is a sentence in place of bar and legend with three goals or fewer', () => {
    const html = renderLines(groupsOf(['aanvaller', 'Aanvallers', 2], ['middenvelder', 'Middenvelders', 1]))

    expect(html).toContain('<p>2 doelpunten van aanvallers en 1 van een middenvelder.</p>')
    expect(html).not.toContain('hf-split-bar')
    expect(html).toContain('De linie van de doelpuntenmaker.')
    expect(renderLines(groupsOf(['verdediger', 'Verdedigers', 1]))).toContain('1 doelpunt van een verdediger.')
  })

  it('is only a sentence with the season when we do not know the line of every goal', () => {
    const html = renderLines({ ...lineGroups, total: 12 }, { season: '1998/99' })

    expect(html).toContain('Van 1998/99 kennen we niet van elk doelpunt de linie.')
    expect(html).not.toContain('hf-split-bar')
    expect(html).not.toContain('van aanvallers')
    expect(html).not.toContain('De linie van de doelpuntenmaker.')
  })

  it('says nothing of a first season over all seasons', () => {
    const html = renderLines(lineGroups, {})

    expect(html).toContain(
      '<p class="hf-meta hf-text-remark">De linie van de doelpuntenmaker. Eigen doelpunten tellen niet mee.</p>',
    )
    expect(html).not.toMatch(/sinds/i)
  })

  it('is only a sentence over all seasons when we do not know the line of every goal', () => {
    const html = renderLines({ ...lineGroups, total: 12 }, {})

    expect(html).toContain('<p>Niet van elk doelpunt kennen we de linie.</p>')
    expect(html).not.toContain('hf-split-bar')
    expect(html).not.toContain('van aanvallers')
  })

  it('is a sentence without goals, with the competition it counts', () => {
    const html = render(
      <GoalsPerLineCard
        competition="league"
        competitions={['Eredivisie']}
        groups={{ counted: 0, groups: [], total: 0 }}
      />,
    )

    expect(html).toContain('We kennen nog geen doelpunten per linie van de Eredivisie.')
    expect(html).not.toContain('hf-split-bar')
  })
})

describe('GoalsPerCountryCard', () => {
  const groups: GoalGroups = {
    counted: 10,
    groups: [
      { goals: 8, key: 'NL', name: 'Nederland' },
      { goals: 2, key: 'DK', name: 'Denemarken' },
    ],
    total: 11,
  }

  it('shows the countries in words, says it is the country of the scorer and on how many goals it rests', () => {
    const html = render(<GoalsPerCountryCard competition="all" competitions={['Eredivisie']} groups={groups} />)

    expect(html).toContain('Doelpunten per land')
    expect(html).toContain('Nederland')
    expect(html).toContain('Denemarken')
    expect(html).toContain('Het land van de doelpuntenmaker.')
    expect(html).toContain('Van 1 van de 11 doelpunten kennen we het land van de doelpuntenmaker niet.')
  })

  it('shows five countries and links to all of them, only with more than five (#2646)', () => {
    const six: GoalGroups = {
      counted: 21,
      groups: ['NL', 'DK', 'SE', 'IS', 'NO', 'FI'].map((key, index) => ({ goals: 6 - index, key, name: key })),
      total: 21,
    }
    const html = render(<GoalsPerCountryCard competition="league" competitions={['Eredivisie']} groups={six} />)

    expect(html).toContain('Noorwegen')
    expect(html).not.toContain('Finland')
    expect(html).toContain('href="/spelers/doelpunten/landen?competitie=eredivisie"')
    expect(html.replaceAll(/<[^>]*>/g, '')).toContain('Alle 6 landen')
    expect(render(<GoalsPerCountryCard competition="all" competitions={[]} groups={groups} />)).not.toContain('/landen')
  })

  it('is a sentence without goals', () => {
    const html = render(
      <GoalsPerCountryCard
        competition="cup"
        competitions={['Eredivisie']}
        groups={{ counted: 0, groups: [], total: 0 }}
      />,
    )

    expect(html).toContain('We kennen nog geen doelpunten per land van de KNVB Beker en de Johan Cruijff Schaal.')
  })
})

describe('the matches without known scorers under Per linie and Doelpunten per land', () => {
  const groups: GoalGroups = { counted: 4, groups: [{ goals: 4, key: 'aanvaller', name: 'Aanvallers' }], total: 4 }
  const countries: GoalGroups = { counted: 4, groups: [{ goals: 4, key: 'NL', name: 'Nederland' }], total: 4 }
  const missing = 'Van 88 van de 1.439 wedstrijden kennen we de doelpuntenmakers niet.'
  const cards = (known: number) => {
    const coverage = { known, played: 1439 }

    return [
      render(<GoalsPerLineCard competition="all" competitions={['Eredivisie']} coverage={coverage} groups={groups} />),
      render(
        <GoalsPerCountryCard competition="all" competitions={['Eredivisie']} coverage={coverage} groups={countries} />,
      ),
    ]
  }

  it('are a sentence under both cards, and nothing when we know them all', () => {
    for (const html of cards(1351)) {
      expect(html).toContain(missing)
    }

    for (const html of cards(1439)) {
      expect(html).not.toContain('kennen we de doelpuntenmakers niet')
    }
  })

  it('are said under Per linie too when the card has no bar', () => {
    const html = render(
      <GoalsPerLineCard
        competition="all"
        competitions={['Eredivisie']}
        coverage={{ known: 1351, played: 1439 }}
        groups={{ counted: 1, groups: groups.groups, total: 4 }}
      />,
    )

    expect(html).toContain('Niet van elk doelpunt kennen we de linie.')
    expect(html).toContain(missing)
  })
})
