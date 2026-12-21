import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { CardLink } from '../card-link/CardLink'
import { Card } from './Card'

describe('Card.Strip', () => {
  it('holds the links of the card in a bar with the colour of the game, and the bar is no link', () => {
    const { container } = render(
      <Card aria-label="Fjouwer" game="fjouwer">
        <p>Jouw vier</p>
        <Card.Strip>
          <CardLink href="/fans/fjouwer">Wijzig je vier</CardLink>
        </Card.Strip>
      </Card>,
    )

    const strip = container.querySelector('.hf-card-strip')

    expect(strip?.tagName).toBe('DIV')
    expect(strip?.className).toBe('hf-card-strip')
    expect(strip?.closest('a')).toBeNull()
    expect(strip?.parentElement?.lastElementChild).toBe(strip)
    expect(screen.getByRole('link', { name: 'Wijzig je vier' }).getAttribute('href')).toBe('/fans/fjouwer')
  })

  it('takes a class for the blue and the red strip, and none for the strip of a game', () => {
    const { container } = render(
      <>
        <Card.Strip tone="blue">
          <CardLink href="/a">Een</CardLink>
        </Card.Strip>
        <Card.Strip tone="red">
          <CardLink href="/b">Twee</CardLink>
        </Card.Strip>
        <Card.Strip tone="game">
          <CardLink href="/c">Drie</CardLink>
        </Card.Strip>
      </>,
    )

    expect([...container.querySelectorAll('.hf-card-strip')].map((strip) => strip.className)).toEqual([
      'hf-card-strip hf-card-strip-blue',
      'hf-card-strip hf-card-strip-red',
      'hf-card-strip',
    ])
  })

  it('has two links next to each other, each named by its own text', () => {
    render(
      <Card.Strip>
        <CardLink href="/fans/fan-e-tribune">Schrijf een verhaal</CardLink>
        <CardLink href="/fans/fan-e-tribune#je-verhalen">Je verhalen</CardLink>
      </Card.Strip>,
    )

    expect(screen.getAllByRole('link').map((link) => link.textContent)).toEqual(['Schrijf een verhaal', 'Je verhalen'])
  })

  it('has no button, so a step that only goes to a page is a link', () => {
    render(
      <Card.Strip tone="red">
        <CardLink href="/fans/mijn-account#opheffen">Account opheffen</CardLink>
      </Card.Strip>,
    )

    expect(screen.queryByRole('button')).toBeNull()
  })

  it('has the name Card.Strip in the tools for developers', () => {
    expect(Card.Strip.displayName).toBe('Card.Strip')
  })
})
