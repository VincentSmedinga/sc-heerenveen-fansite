// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it } from 'vitest'

import type { CoachResult } from './coachResults'

import { CoachResultsCard } from './CoachResultsCard'

const competitions = ['Eredivisie', 'KNVB Beker']

const result = (extra: Partial<CoachResult>): CoachResult => ({
  drawn: 1,
  from: '2015-07-01',
  includesTwoPointSeasons: false,
  interim: false,
  lost: 1,
  name: 'Foppe de Haan',
  period: '2015 – 2016',
  played: 3,
  pointsPerMatch: '1,33',
  won: 1,
  ...extra,
})

afterEach(cleanup)

describe('CoachResultsCard', () => {
  it('sorts the column Hoofdtrainer on the first day of the period, the oldest first, not on the name', () => {
    render(
      <CoachResultsCard
        choice="all"
        competitions={competitions}
        results={[
          result({ from: '2022-07-01', name: 'Aad Aalders' }),
          result({ from: '2016-07-01', name: 'Bart Visser' }),
          result({ from: '2019-07-01', name: 'Cor Bakker' }),
        ]}
        since="1990/91"
        surface="soft"
      />,
    )

    const names = () => screen.getAllByRole('rowheader').map((header) => header.textContent?.split('2015')[0])
    const sort = () => fireEvent.click(screen.getByRole('button', { name: 'Hoofdtrainer' }))

    sort()
    expect(names()).toEqual(['Bart Visser', 'Cor Bakker', 'Aad Aalders'])
    expect(screen.getByRole('status').textContent).toBe('Gesorteerd op Hoofdtrainer, van oud naar nieuw')

    sort()
    expect(names()).toEqual(['Aad Aalders', 'Cor Bakker', 'Bart Visser'])
    expect(screen.getByRole('status').textContent).toBe('Gesorteerd op Hoofdtrainer, van nieuw naar oud')

    // The third click gives the order of the page back.
    sort()
    expect(names()).toEqual(['Aad Aalders', 'Bart Visser', 'Cor Bakker'])
  })

  it('is nothing without a coach', () => {
    expect(
      renderToStaticMarkup(
        <CoachResultsCard choice="all" competitions={competitions} results={[]} since="2010/11" surface="soft" />,
      ),
    ).toBe('')
  })

  it('shows the name with the surname in the stronger weight, and the period on a line under it', () => {
    const html = renderToStaticMarkup(
      <CoachResultsCard
        choice="all"
        competitions={competitions}
        results={[result({ name: 'Kees van Wonderen' })]}
        since="2010/11"
        surface="soft"
      />,
    )

    expect(html).toContain(
      '<th scope="row"><span class="hf-player-name"><span class="hf-player-name-given">Kees</span> <span class="hf-player-name-surname">van Wonderen</span></span><span class="hf-meta hf-data-table-secondary">2015 \u2013 2016</span></th>',
    )
  })

  it('tells two periods of one person apart, because the plain header is the key of the row', () => {
    const html = renderToStaticMarkup(
      <CoachResultsCard
        choice="all"
        competitions={competitions}
        results={[result({ period: '2015 \u2013 2016' }), result({ period: '2020 \u2013 2021' })]}
        since="2010/11"
        surface="soft"
      />,
    )

    expect(html.match(/hf-data-table-secondary">(\d{4} \u2013 \d{4})</g)).toHaveLength(2)
  })

  it('puts "interim" in front of the period of a person who stood in', () => {
    const html = renderToStaticMarkup(
      <CoachResultsCard
        choice="league"
        competitions={competitions}
        results={[result({ interim: true })]}
        since="2010/11"
        surface="soft"
      />,
    )

    expect(html).toContain(
      '<span class="hf-meta hf-data-table-secondary">interim<span class="hf-visually-hidden">,</span> <span aria-hidden="true">·</span> 2015 \u2013 2016</span>',
    )
    expect(html).toContain('in de Eredivisie')
  })

  it('names the competition of the matches in the caption and under the table', () => {
    const html = renderToStaticMarkup(
      <CoachResultsCard
        choice="league"
        competitions={['Eredivisie', 'Eerste divisie']}
        results={[result({})]}
        since="1990/91"
        surface="soft"
      />,
    )

    expect(html).toContain('de nieuwste eerst, in de competitie</caption>')
    expect(html).toContain('>Alleen de competitie, sinds 1990/91</p>')
  })
})
