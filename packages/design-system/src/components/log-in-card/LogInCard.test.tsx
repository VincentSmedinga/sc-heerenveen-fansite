import { render, screen } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { Card } from '../card/Card'
import { LogInCard } from './LogInCard'

// The CSS is read as text: jsdom doesn't apply rules in a cascade layer or container queries.
const css = readFileSync(join(import.meta.dirname, 'log-in-card.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')

describe('LogInCard', () => {
  it('is a Sand card with the heading Inloggen, the message and the form, and no landmark of its own', () => {
    render(
      <LogInCard message="Log in om mee te doen.">
        <form aria-label="Formulier" />
      </LogInCard>,
    )

    const card = screen.getByRole('heading', { name: 'Inloggen' }).parentElement as HTMLElement

    expect(card.className).toBe('hf-card hf-card-warm hf-log-in-card')
    expect(card.tagName).toBe('DIV')
    expect(card.hasAttribute('aria-labelledby')).toBe(false)
    expect(screen.queryByRole('region')).toBeNull()
    expect(screen.getByRole('heading', { level: 2, name: 'Inloggen' })).toBeTruthy()
    expect(card.textContent).toContain('Log in om mee te doen.')
    expect(screen.getByRole('form', { name: 'Formulier' })).toBeTruthy()
  })

  it('takes the level of its heading and an id of its own, so a page can hold more than one', () => {
    render(
      <LogInCard id="wedstrijd-12" level={3} message="Log in.">
        <p>Formulier</p>
      </LogInCard>,
    )

    expect(screen.getByRole('heading', { level: 3, name: 'Inloggen' }).id).toBe('wedstrijd-12-kop')
    expect(screen.getByRole('heading', { name: 'Inloggen' }).parentElement?.id).toBe('wedstrijd-12')
  })

  it('is the same card on its own and inside another card', () => {
    const { container } = render(
      <Card>
        <LogInCard message="Log in.">
          <p>Formulier</p>
        </LogInCard>
      </Card>,
    )

    expect(container.querySelectorAll('.hf-card .hf-log-in-card.hf-card-warm')).toHaveLength(1)
  })
})

describe('log-in-card.css', () => {
  it('makes the card a container, so the width of the button follows the card', () => {
    expect(css).toMatch(/container: hf-log-in-card \/ inline-size;/)
  })

  it('makes the button as wide as the card in a narrow container only, and not by the width of the window', () => {
    const query = css.match(/@container hf-log-in-card \(inline-size < [\d.]+rem\) \{([^@]*?)\}\s*\}/)

    expect(query?.[1]).toMatch(/\.hf-form-actions > button \{\s*inline-size: 100%;/)
    expect(css).not.toMatch(/@media/)
    expect(css.match(/inline-size: 100%/g)).toHaveLength(1)
  })

  it('keeps its heading in the ordinary colour inside the card of a game', () => {
    expect(css).toMatch(/--hf-card-heading-colour: var\(--hf-colour-text-heading\);/)
  })

  it('keeps the field no wider than an address needs', () => {
    expect(css).toMatch(/\.hf-field \{\s*max-inline-size: 24rem;/)
  })

  it('gives the card less padding inside another card', () => {
    expect(css).toMatch(/\.hf-card \.hf-log-in-card \{[^}]*--hf-card-padding-block: var\(--hf-space-m\)/)
  })
})
