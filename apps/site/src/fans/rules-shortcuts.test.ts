import { describe, expect, it } from 'vitest'

import { rulesShortcuts } from './rules-shortcuts'

describe('the bar "Op deze pagina" of the rules', () => {
  it('has the games in the order of the cards, and Account last', () => {
    expect(rulesShortcuts.map(({ href }) => href)).toEqual([
      '#prognose',
      '#uitblinker',
      '#fjouwer',
      '#tribune',
      '#account',
    ])
  })
})
