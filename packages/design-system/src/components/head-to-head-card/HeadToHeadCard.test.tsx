import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { render } from '../../test-dots'
import { HeadToHeadCard } from './HeadToHeadCard'

describe('HeadToHeadCard', () => {
  it('is a section named by its h2 "Onderling"', () => {
    render(<HeadToHeadCard club="Testclub" />)

    expect(screen.getByRole('region', { name: 'Onderling' })).toBeTruthy()
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('Onderling')
  })

  it('says the counts in words, in the order bar, words, sentence, extra, meta, note and link', () => {
    render(
      <HeadToHeadCard
        club="Testclub"
        clubHref="/tegenstanders/testclub"
        extra="De 4e zege op rij."
        meta="Alle wedstrijden sinds 1990/91, tot en met deze."
        note="Van 1991/92 missen we wedstrijden."
        sentence="Onze 3e zege op Testclub in 7 duels."
        tally={{ drawn: 2, lost: 2, won: 3 }}
      />,
    )

    const card = screen.getByRole('region')
    const order = [
      '3 gewonnen · 2 gelijk · 2 verloren',
      'Onze 3e zege op Testclub in 7 duels.',
      'De 4e zege op rij.',
      'Alle wedstrijden sinds 1990/91, tot en met deze.',
      'Van 1991/92 missen we wedstrijden.',
      'Alles over Testclub',
    ].map((part) => card.textContent.indexOf(part))

    expect(order.every((at) => at >= 0)).toBe(true)
    expect(order).toEqual(order.toSorted((a, b) => a - b))
    expect(card.querySelector('.hf-split-bar')?.getAttribute('aria-hidden')).toBe('true')
    expect(screen.getByRole('link', { name: 'Alles over Testclub' }).getAttribute('href')).toBe(
      '/tegenstanders/testclub',
    )
  })

  it('puts the extra sentence after the bold one in the same paragraph, and only the first is bold', () => {
    render(<HeadToHeadCard club="Testclub" extra="De 4e zege op rij." sentence="Onze 3e zege in 7 duels." />)

    const paragraph = screen.getByText('Onze 3e zege in 7 duels.').closest('p')

    expect(paragraph?.textContent).toBe('Onze 3e zege in 7 duels. De 4e zege op rij.')
    expect(paragraph?.querySelectorAll('strong')).toHaveLength(1)
    expect(paragraph?.querySelector('strong')?.textContent).toBe('Onze 3e zege in 7 duels.')
  })

  it.each([
    [
      { meta: 'Alle wedstrijden.', note: 'Van 1991/92 missen we wedstrijden.' },
      'Alle wedstrijden. Van 1991/92 missen we wedstrijden.',
    ],
    [{ meta: 'Alle wedstrijden.' }, 'Alle wedstrijden.'],
    [{ note: 'Van 1991/92 missen we wedstrijden.' }, 'Van 1991/92 missen we wedstrijden.'],
  ])('puts what it counted and what it misses in one line at the foot (%j)', (lines, text) => {
    render(<HeadToHeadCard club="Testclub" clubHref="/testclub" {...lines} />)

    const notes = screen.getByRole('region').querySelectorAll('p.hf-text-remark')

    expect(notes).toHaveLength(1)
    expect(notes[0]?.textContent).toBe(text)
  })

  it('has only the heading without anything to show', () => {
    render(<HeadToHeadCard club="Testclub" />)

    const card = screen.getByRole('region')

    expect(card.textContent).toBe('Onderling')
    expect(card.querySelector('.hf-split-bar')).toBeNull()
    expect(screen.queryByRole('link')).toBeNull()
  })
})
