import { describe, expect, it } from 'vitest'

// The source of every file of Beheer: the screens and what they are made of.
const sources = import.meta.glob<string>(['../app/beheer/**/*.tsx', './**/*.tsx', '!../**/*.test.tsx'], {
  eager: true,
  import: 'default',
  query: '?raw',
})

describe('the cards of Beheer', () => {
  it('have no strip at the foot: their link is a card link (issue 3083)', () => {
    expect(Object.keys(sources).length).toBeGreaterThan(50)

    const withStrip = Object.entries(sources).filter(([, source]) => /<Card\.Strip|<CardStrip/u.test(source))

    expect(withStrip.map(([path]) => path)).toEqual([])
  })
})
