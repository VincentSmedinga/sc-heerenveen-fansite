import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { OwnPointsCard } from './OwnPointsCard'

const figures = [
  { figure: '165', label: 'dit seizoen' },
  { figure: '3e', label: 'in de stand' },
]

describe('OwnPointsCard', () => {
  it('has the heading "Je punten" and names the card after it', () => {
    render(<OwnPointsCard figures={figures} />)

    expect(screen.getByRole('region', { name: 'Je punten' })).toBeTruthy()
    expect(screen.getByRole('heading', { level: 2, name: 'Je punten' })).toBeTruthy()
  })

  it('lists the figures with their words, the points of the season first', () => {
    render(<OwnPointsCard figures={figures} />)

    expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      '165 dit seizoen',
      '3e in de stand',
    ])
  })

  it('shows what stands under the figures', () => {
    render(
      <OwnPointsCard figures={figures}>
        <a href="#voorspellingen">Al je voorspellingen</a>
      </OwnPointsCard>,
    )

    expect(screen.getByRole('link', { name: 'Al je voorspellingen' })).toBeTruthy()
  })

  it('is in the strong surface', () => {
    render(<OwnPointsCard figures={figures} />)

    expect(screen.getByRole('region', { name: 'Je punten' }).classList.contains('hf-card-strong')).toBe(true)
  })
})
