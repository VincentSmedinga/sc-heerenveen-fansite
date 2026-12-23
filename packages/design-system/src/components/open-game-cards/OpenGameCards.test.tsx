import { render, screen } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { type OpenGameCardItem, OpenGameCards } from './OpenGameCards'

const prognose: OpenGameCardItem = {
  game: 'prognose',
  href: '/fans/foarsizzing',
  link: 'Voorspel de uitslag',
  linkName: 'Voorspel de uitslag van sc Heerenveen – FC Twente',
  name: 'Foarsizzing',
}

const uitblinker: OpenGameCardItem = { ...prognose, game: 'uitblinker', name: 'Útblinker' }

describe('OpenGameCards', () => {
  it('has a card for each game, in order, each named by its h2', () => {
    render(<OpenGameCards items={[prognose, uitblinker]} />)

    expect(screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent)).toEqual([
      'Foarsizzing',
      'Útblinker',
    ])
    expect(screen.getByRole('region', { name: 'Útblinker' }).className).toContain('hf-card-game-uitblinker')
    expect(screen.getByRole('region', { name: 'Foarsizzing' }).className).not.toContain('hf-card-soft')
  })

  it('has a link that is named by what it is about, and no tag', () => {
    const { container } = render(<OpenGameCards items={[prognose]} />)

    expect(
      screen.getByRole('link', { name: 'Voorspel de uitslag van sc Heerenveen – FC Twente' }).getAttribute('href'),
    ).toBe('/fans/foarsizzing')
    expect(container.querySelector('.hf-tag')).toBeNull()
  })

  it('starts the ids of the headings with the prefix it is given', () => {
    render(<OpenGameCards idPrefix="spel" items={[prognose, uitblinker]} />)

    expect(screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.id)).toEqual([
      'spel-prognose',
      'spel-uitblinker',
    ])
  })

  it('is nothing without a game', () => {
    expect(render(<OpenGameCards items={[]} />).container.innerHTML).toBe('')
  })

  it('puts the cards below each other, with their own padding and heading size', () => {
    const css = readFileSync(join(import.meta.dirname, 'open-game-cards.css'), 'utf8')

    expect(css).toContain('grid-template-columns: minmax(0, 1fr);')
    expect(css.match(/grid-template-columns/g)).toHaveLength(1)
    expect(css).not.toMatch(/--hf-card-padding|font-size|@container/)
  })
})
