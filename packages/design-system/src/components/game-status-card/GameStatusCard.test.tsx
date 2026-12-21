import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { GameStatusCard } from './GameStatusCard'

const tag = { text: 'Open tot zaterdag 16:45', tone: 'open' } as const

describe('GameStatusCard', () => {
  it('is named by an h2, carries the watermark of its game and says how it stands', () => {
    render(
      <GameStatusCard
        action={{ href: '/fans/foarsizzing', label: 'Naar Foarsizzing', type: 'link' }}
        game="prognose"
        heading="Foarsizzing"
        tag={tag}
      >
        <p>48 fans voorspelden al.</p>
      </GameStatusCard>,
    )

    const card = screen.getByRole('region', { name: 'Foarsizzing' })

    expect(card.className).toContain('hf-card-game-prognose')
    expect(screen.getByRole('heading', { level: 2, name: 'Foarsizzing' })).toBeDefined()
    expect(screen.getByText('Open tot zaterdag 16:45').className).toContain('hf-tag-open')
    expect(screen.getByText('48 fans voorspelden al.')).toBeDefined()
    expect(screen.getByRole('link', { name: 'Naar Foarsizzing' }).getAttribute('href')).toBe('/fans/foarsizzing')
  })

  it('puts the tag in the row of the heading, and shows the points of the last round under the text', () => {
    const { container } = render(
      <GameStatusCard
        action={{ href: '/fans/foarsizzing', label: 'Wijzig je voorspelling', type: 'link' }}
        game="prognose"
        heading="Foarsizzing"
        lastRound={{ place: '3e in de stand', points: '+25' }}
        tag={tag}
      >
        <p>Jouw voorspelling: rust 1–0, eind 2–1.</p>
      </GameStatusCard>,
    )

    const head = container.querySelector('.hf-game-status-head')

    expect(head?.querySelector('h2')?.textContent).toBe('Foarsizzing')
    expect(head?.querySelector('.hf-tag')?.textContent).toBe('Open tot zaterdag 16:45')
    expect(screen.getByText('+25').className).toContain('hf-tag-highlight')
    expect(screen.getByText(/Vorige ronde/).textContent).toBe('Vorige ronde +25 · 3e in de stand')
    expect(container.querySelector('section')?.className).toContain('hf-game-status-card')
  })

  it('shows the points of the last round without a place when there is none', () => {
    render(
      <GameStatusCard
        action={{ href: '/fans/fjouwer', label: 'Naar Fjouwer', type: 'link' }}
        game="fjouwer"
        heading="Fjouwer"
        lastRound={{ points: '+4' }}
        tag={tag}
      />,
    )

    expect(screen.getByText(/Vorige ronde/).textContent).toBe('Vorige ronde +4')
  })

  it('has no tag and no line of the last round for a visitor who is not logged in', () => {
    const { container } = render(
      <GameStatusCard
        action={{ href: '/fans/foarsizzing', label: 'Naar Foarsizzing', type: 'link' }}
        game="prognose"
        heading="Foarsizzing"
      />,
    )

    expect(container.querySelector('.hf-tag')).toBeNull()
    expect(screen.queryByText(/Vorige ronde/)).toBeNull()
  })

  it('has a button that goes to the page for what is still to be done, and then no link', () => {
    const { container } = render(
      <GameStatusCard
        action={{ href: '/fans/fjouwer', label: 'Kies je vier', type: 'button' }}
        game="fjouwer"
        heading="Fjouwer"
        tag={{ text: 'Nog te doen', tone: 'todo' }}
      />,
    )

    expect(screen.getByRole('button', { name: 'Kies je vier' })).toBeDefined()
    expect(container.querySelector('form')?.getAttribute('action')).toBe('/fans/fjouwer')
    expect(screen.queryByRole('link')).toBeNull()
  })

  it('can have a soft button and a second link under it, for the card of Fan ’e tribune', () => {
    const { container } = render(
      <GameStatusCard
        action={{ appearance: 'soft', href: '/fans/fan-e-tribune', label: 'Schrijf een verhaal', type: 'button' }}
        game="tribune"
        heading="Fan ’e tribune"
        more={{ href: '/fans/fan-e-tribune', label: 'Je verhalen' }}
      />,
    )

    expect(screen.getByRole('button', { name: 'Schrijf een verhaal' }).className).toContain('hf-button-soft')
    expect(screen.getByRole('link', { name: 'Je verhalen' }).getAttribute('href')).toBe('/fans/fan-e-tribune')
    expect(container.querySelector('.hf-card-game-tribune')).not.toBeNull()
  })
})
