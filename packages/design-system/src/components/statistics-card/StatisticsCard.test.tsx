import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { StatisticsCard } from './StatisticsCard'

const figures = [
  { figure: '6', label: 'fans voorspelden dit seizoen' },
  { figure: '17.119', label: 'voorspellingen in het archief van de Fansite, 2001 tot 2007' },
]

describe('StatisticsCard', () => {
  it('takes the colour and the drawing of its game', () => {
    render(<StatisticsCard figures={figures} game="prognose" />)

    expect(screen.getByRole('region', { name: 'In cijfers' }).classList.contains('hf-card-game-prognose')).toBe(true)
  })

  it('names the card "In cijfers" with a heading that stays in the document', () => {
    render(<StatisticsCard figures={figures} />)

    const card = screen.getByRole('region', { name: 'In cijfers' })

    expect(card).toBeTruthy()
    expect(screen.getByRole('heading', { level: 2, name: 'In cijfers' }).classList.contains('hf-visually-hidden')).toBe(
      true,
    )
  })

  it('lists each figure with its words, so a screen reader reads one sentence per figure', () => {
    render(<StatisticsCard figures={figures} />)

    const items = screen.getAllByRole('listitem')

    expect(items.map((item) => item.textContent)).toEqual([
      '6 fans voorspelden dit seizoen',
      '17.119 voorspellingen in het archief van de Fansite, 2001 tot 2007',
    ])
  })

  it('takes the id of another heading, so two cards on a page do not share one', () => {
    render(<StatisticsCard figures={figures} id="in-cijfers-2" />)

    expect(screen.getByRole('region', { name: 'In cijfers' }).getAttribute('aria-labelledby')).toBe('in-cijfers-2')
  })

  it('is in the soft surface', () => {
    render(<StatisticsCard figures={figures} />)

    expect(screen.getByRole('region', { name: 'In cijfers' }).classList.contains('hf-card-soft')).toBe(true)
  })

  it('takes the name of its heading from the page, for a page with a card for each game', () => {
    render(
      <StatisticsCard
        figures={[{ figure: '6', label: 'fans voorspelden dit seizoen' }]}
        heading="In cijfers van Foarsizzing"
        id="in-cijfers-prognose"
      />,
    )

    const card = screen.getByRole('region', { name: 'In cijfers van Foarsizzing' })

    expect(card.getAttribute('aria-labelledby')).toBe('in-cijfers-prognose')
  })
})
