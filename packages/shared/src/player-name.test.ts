import { describe, expect, it } from 'vitest'

import { capitaliseName, nameKey } from './player-name.ts'

describe('capitaliseName', () => {
  it('gives a surname in front a capital, whatever the prefix', () => {
    expect(['van Testma', 'van der Voorbeeld', 'da Proef'].map(capitaliseName)).toEqual([
      'Van Testma',
      'Van der Voorbeeld',
      'Da Proef',
    ])
  })

  it('leaves a name that starts with a capital or an apostrophe', () => {
    expect(['Thom van Testma', '’t Hart', "'t Hart", ''].map(capitaliseName)).toEqual([
      'Thom van Testma',
      '’t Hart',
      "'t Hart",
      '',
    ])
  })
})

describe('nameKey (#2355)', () => {
  it('folds capitals, accents and extra spaces', () => {
    expect(nameKey('  Éric  VAN Dijk ')).toBe('eric van dijk')
  })

  it('turns a dash, a full stop and an apostrophe into a space', () => {
    expect(nameKey('Jan-Piet Testman')).toBe('jan piet testman')
    expect(nameKey('Jan Testman jr.')).toBe('jan testman jr')
    expect(nameKey("Jan O'Test")).toBe('jan o test')
  })

  it('writes Þ as th and ð as d, as the files do', () => {
    expect(nameKey('Þór Testsson')).toBe('thor testsson')
    expect(nameKey('Guðni Testsson')).toBe('gudni testsson')
  })

  it('keeps a son with jr. apart from his father', () => {
    expect(nameKey('Jan Testman jr.')).not.toBe(nameKey('Jan Testman'))
  })
})
