import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { render } from '../../test-dots'
import { GameStatusCard } from './GameStatusCard'

const tag = { text: 'Open tot zaterdag 16:45', tone: 'open' } as const

describe('GameStatusCard', () => {
  it('is named by an h2, carries the watermark of its game and says how it stands', () => {
    render(
      <GameStatusCard
        action={{ href: '/fans/foarsizzing', label: 'Naar Foarsizzing' }}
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
        action={{ href: '/fans/foarsizzing', label: 'Wijzig je voorspelling' }}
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
        action={{ href: '/fans/fjouwer', label: 'Naar Fjouwer' }}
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
        action={{ href: '/fans/foarsizzing', label: 'Naar Foarsizzing' }}
        game="prognose"
        heading="Foarsizzing"
      />,
    )

    expect(container.querySelector('.hf-tag')).toBeNull()
    expect(screen.queryByText(/Vorige ronde/)).toBeNull()
  })

  it('has a link in the strip at the foot of the card for what is still to be done, and no button', () => {
    const { container } = render(
      <GameStatusCard
        action={{ href: '/fans/fjouwer', label: 'Kies je vier' }}
        game="fjouwer"
        heading="Fjouwer"
        tag={{ text: 'Nog te doen', tone: 'todo' }}
      />,
    )

    const strip = container.querySelector('.hf-card-strip')

    expect(screen.getByRole('link', { name: 'Kies je vier' }).getAttribute('href')).toBe('/fans/fjouwer')
    expect(strip?.contains(screen.getByRole('link', { name: 'Kies je vier' }))).toBe(true)
    expect(container.querySelector('form')).toBeNull()
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('puts the strip last in the card, whatever the tag says, also without a tag', () => {
    const { container } = render(
      <>
        <GameStatusCard
          action={{ href: '/fans/utblinker', label: 'Naar Útblinker' }}
          game="uitblinker"
          heading="Útblinker"
          lastRound={{ points: '+4' }}
          tag={{ text: 'Klaar', tone: 'neutral' }}
        />
        <GameStatusCard action={{ href: '/fans/fankwis', label: 'Naar Fankwis' }} game="fantest" heading="Fankwis" />
      </>,
    )

    for (const card of container.querySelectorAll('section')) {
      expect(card.lastElementChild?.className).toBe('hf-card-strip')
    }
  })

  it('has a second link next to the first in the same strip, for the card of Fan ’e tribune', () => {
    const { container } = render(
      <GameStatusCard
        action={{ href: '/fans/fan-e-tribune', label: 'Schrijf een verhaal' }}
        game="tribune"
        heading="Fan ’e tribune"
        more={{ href: '/fans/fan-e-tribune#je-verhalen', label: 'Je verhalen' }}
      />,
    )

    const links = [...(container.querySelector('.hf-card-strip')?.querySelectorAll('a') ?? [])]

    expect(links.map((link) => link.textContent)).toEqual(['Schrijf een verhaal', 'Je verhalen'])
    expect(screen.getByRole('link', { name: 'Je verhalen' }).getAttribute('href')).toBe(
      '/fans/fan-e-tribune#je-verhalen',
    )
    expect(container.querySelector('.hf-card-game-tribune')).not.toBeNull()
    expect(screen.queryByRole('button')).toBeNull()
  })
})
